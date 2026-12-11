# Korea in ASCII: 런칭 후보 (direction/launch-combined → direction/launch-plus)

> 스크린샷(205장, 약 70MB)은 배포물 크기를 줄이려고 master에서 뺐습니다. 이 문서의 이미지는 커밋 `140b7fa`(브랜치 `direction/launch-rc5`)에 있는 원본을 가리킵니다.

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

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-11-heritage-panel-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-12-heritage-panel-mobile.png)

### 2. 정문 korea.html → SEO 페이지 연결
- 컬렉션 타일 40개 → `places/<key>.html`
- 챕터(지역) 카드 → `regions/<key>.html` ("Travel guide: all 10 places") + 기존 Atlas 링크 유지
- 장소 카드 → `places/<key>.html` + VisitKorea
- 상단 내비에 Guide, Postcard 추가, 공유 섹션에 "Make your name postcard" 버튼, 푸터 링크 추가 (4개 언어 문구 추가)

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-01-korea-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-02-korea-chapter-links-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-03-korea-mobile.png)

### 3. 스폰서·광고 박스 기본 숨김
- `SPONSOR_TODO`(korea.html), `AD_SLOT_TODO`(SEO 페이지)는 `hidden` 상태로 나가고, `?sponsor=1`일 때만 보입니다.

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-15-korea-share-no-sponsor.png)

### 4. 모든 장소 페이지에 엽서 CTA
- `scripts/build-pages.js`에 "Make your name postcard with this landmark" 섹션을 추가하고 재생성했습니다(빌드 자체 검사에 CTA 존재 assert 포함).

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-04-place-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-05-place-postcard-cta-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-06-place-postcard-cta-mobile.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-07-region-jeju-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-08-region-jeju-mobile.png)

### 5. 엽서: 기본 Hanji + 어두운 스타일 가독성
- `?m=<key>`는 이미 지원되어 있었고 그대로 씁니다(장소 페이지 CTA가 이 값을 넘김).

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-09-postcard-bulguksa-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-10-postcard-bulguksa-mobile.png)

전/후 비교 (Neon, "Alexander → 알렉산더"):

| 전 | 후 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-13b-card-neon-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-13-card-neon-legible.png) |

기본 스타일 Ink & Hanji:

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/launch-14-card-hanji-default.png)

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

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-05-hangul-card-site-url.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-06-studio-endcard-site-url.png)

### 3. 한글 배우기를 사이트 곳곳에서 연결
- 정문 `korea.html`: 상단 내비와 푸터에 "Learn Hangul"(4개 언어 문구: Learn Hangul / ハングルを学ぶ / 学韩文 / 한글 배우기).
- SEO 페이지 상단 내비에 "Learn Hangul", 푸터에 "Learn to read Hangul in 4 lessons", 허브(`places/`) 상단에 한 줄 링크.
- 레슨이 이름을 읽게 하는 장소 4곳(석굴암·돌하르방·경복궁·창덕궁)의 장소 페이지에 "Learn to read 경복궁: free Hangul lesson 3 of 4 →"를 택시용 한글 이름 바로 아래에 넣었고 `hangul.html#lesson-<n>`으로 바로 갑니다. 레슨 목록은 `data/hangul.js`에서 읽으므로 레슨이 바뀌면 빌드가 따라갑니다(자체 검사 assert 포함).
- heritage.html, postcard.html 상단 내비에도 "Hangul" 추가. hangul.html 로고는 정문으로, 푸터에 가이드·엽서·3D 지도 링크를 넣었습니다.

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-03-place-learn-hangul-link.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-04-hub-desktop-hangul.png)

### 4. 모바일 상단 메뉴
- 전에는 390px에서 정문 내비가 아예 숨겨져 있었고, SEO 페이지는 링크 8개가 3줄로 쌓였습니다.
- 이제 두 곳 모두 "Menu ≡" 버튼 한 번으로 Guide / Postcard / Learn Hangul이 맨 위에 보이는 패널이 열립니다. `aria-expanded`, `aria-controls`, Esc로 닫고 버튼으로 포커스 복귀, 링크를 누르면 닫힘(`menu.js`, 두 곳 공유). 버튼은 `hidden`으로 나가고 JS가 켜므로 JS가 없으면 링크가 그냥 다 보입니다.
- 정문은 1000px 근처에서 링크 6개 + 언어 선택이 줄바꿈되어서, 1199px 이하에서는 메뉴 패널로 넣었습니다(언어 선택도 패널 안. 언어는 원래 브라우저 언어로 자동 선택됨).

| 정문 (모바일, 메뉴 열림) | 장소 페이지 (모바일, 메뉴 열림) |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-01-korea-mobile-menu.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-02-place-mobile-menu.png) |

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

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-01-korea-season-banner-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-02-korea-season-banner-mobile.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-03-season-spring-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-04-seasons-hub-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-05-season-winter-mobile.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r3-06-place-best-season-desktop.png)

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
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-01-korea-desktop-season-banner.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-02-korea-mobile-menu-seasons.png) |

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-03-bulguksa-per-field-sources.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-04-yeongdo-saturday-lift.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-05-hallasan-reservation.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc-06-season-winter-mobile-menu.png)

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
| 1 TODO 토큰 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-1-partner-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-1-partner-after.png) |
| 1 한글 제휴 카드 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-1-hangul-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-1-hangul-after.png) |
| 2 히어로 1150px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-2-hero-1150-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-2-hero-1150-after.png) |
| 3 레일 1024px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-3-rail-1024-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-3-rail-1024-after.png) |
| 4 부산 라벨 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-4-busan-label-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-4-busan-label-after.png) |
| 5 계절 1024px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-5-season-1024-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-5-season-1024-after.png) |
| 5 계절 390px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-5-season-390-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-5-season-390-after.png) |
| 7 엽서 390px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-7-postcard-390-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-7-postcard-390-after.png) |
| 10 모바일 지도 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-10-mobile-map-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc2-10-mobile-map-after.png) |

남은 것: 엽서 선택 칸의 가장 긴 이름("Celadon Incense Burner with Openwork Design")은 테스트 환경의 넓은 DejaVu 글꼴에서는 끝 몇 글자가 잘리고, Arial 계열 폭(실기기 SF/Roboto에 가까움)으로 재면 295px < 308px로 들어갑니다. 실기기 확인 필요.

## 라운드 6: 지역 확장 (direction/more-regions)

### 컨셉·타깃
서울·경주·부산·제주 다음으로 외국인이 이미 찾아보는 세 도시를 지도에 올렸습니다. **수원**(화성, 유네스코), **전주**(한옥마을), **안동**(하회마을, 유네스코). 타깃은 서울에 머물며 당일치기나 1박 2일 근교 여행을 고르는 개별 여행자(FIT)와, 두 번째 한국 여행에서 "서울 말고 어디"를 찾는 재방문자입니다. 지역 3개, 장소 12개(지역당 4개)를 더해 전체 7개 지역·52개 장소가 됐습니다.

### 트래픽 메커니즘
- **검색**: 새 장소·지역 페이지 15개가 사이트맵에 들어갔습니다(70개 URL). 노리는 검색어 예시(검색량 미측정): "Suwon Hwaseong Fortress hours", "Hwaseong Haenggung tickets", "Paldalmun", "day trip from Seoul to Suwon", "Jeonju Hanok Village how to get there", "Gyeonggijeon Shrine", "Jeondong Cathedral Jeonju", "Andong Hahoe Village bus", "Hahoe mask dance time", "Byeongsan Seowon", "Dosan Seowon", "Bongjeongsa oldest wooden building", "things to do in Andong". 제목은 장소 페이지 템플릿 그대로입니다("…: Hours, Tickets & How to Get There", 70자 이내 빌드 검사).
- **일정 검색어**: 지역 소개 문단이 "서울에서 어떻게 가는가"(KTX 용산→전주 약 1시간 40분, KTX-이음 서울→안동 약 1시간 50분, 강남 3000번 버스→팔달문)를 출처 있는 사실로만 씁니다. "Seoul to Andong", "Seoul to Jeonju KTX" 같은 이동 검색에 걸리게 하려는 의도입니다.
- **채널**: 기존 루프 그대로입니다. 정문 스토리가 7장으로 늘어 수원·안동·전주 장이 생겼고, 컬렉션 타일, 엽서 배경(52개), 한글 레슨의 "읽을 수 있는 이름"(팔달문, 경기전, 전동성당, 풍남문, 봉정사, 전주 한옥마을 6개 추가), 스튜디오 숏폼 템플릿이 새 장소를 자동으로 씁니다. 지역별 OG 카드 15장도 새로 만들었습니다.

### 수익 모델 (모두 자리표시자)
- 지역별 예약 카드: 수원 = 투어·한복 대여·숙소, 전주 = 한복·KTX·숙소, 안동 = 투어·KTX·숙소. 기존과 같은 `data-affiliate` / `PARTNER_ID_TODO` 속성이며 화면 문구는 "Partner offers coming soon". 토큰은 `?sponsor=1`에서만 보입니다.
- 근교 당일치기는 투어 상품(수원 화성 반나절, 안동 하회 당일)과 KTX 예매 수요가 큰 구간이라 클릭당 가치가 서울 시내보다 높을 수 있습니다(가정, 미검증).
- 가격·후기·평점은 넣지 않았습니다.

### 비주얼
- 지도: 기존 `korea` 모델에 고원 3개 추가. 수원 보라(#a074e0), 전주 장미(#e0709a), 안동 청록(#4fc3d9). 수원은 실제 위치(37.28°N)보다 약 7km 남쪽에 그렸습니다(서울 고원과 붙지 않게, 코드 주석에 명시). 서울 고원은 조금 줄였습니다.
- 라벨: 수원은 서울과 전주 사이에 끼어 새 위치 `label: 'left'`(고원 서쪽)를 추가했고, 전주는 `below`. 정문 스토리 지도는 왼쪽이 잘려서 `left`를 `below`로 그립니다. 1440px·390px에서 라벨끼리 겹치지 않음을 스크린샷으로 확인했습니다(모바일에서 경주 라벨이 안동 고원 가장자리에 몇 px 닿는 것은 남음).
- 모델 12개(헤리티지 ASCII 스킬의 헬퍼만 사용): 화성(성벽+공심돈+깃발), 화성행궁(신풍루와 봉수당), 팔달문(2층 문루+옹성), 방화수류정(성벽 위 십자 지붕 누각과 연못), 전주 한옥마을(기와집 골목+오목대), 경기전(홍살문, 담장 안 정전, 고목), 전동성당(벽돌 본당+비잔틴 돔 종탑 3개), 풍남문(로터리 한가운데 성문), 하회마을(강굽이 마을+부용대), 병산서원(만대루), 도산서원(계단식 서원+시사단), 봉정사(맞배지붕 극락전+삼층석탑. 맞배지붕은 기존 `roof`가 우진각 전용이라 `face`로 직접 만듦).

### 구현한 것
- `data/heritage.js`: 지역 3개(EN/KO 설명), 장소 12개(EN/KO, 시대, VisitKorea 영문 URL). URL 12개는 모두 직접 열어 제목과 내용을 확인했습니다(vcontsId 94415, 109307, 108767, 62377, 110848, 108728, 108717, 108999, 111087, 107434, 111174, 111148).
- `data/place-content.json`: 12곳 모두 RC와 같은 스키마(칸별 출처, unverified 목록), 영문 가이드 249–296단어. 출처는 직접 연 페이지만 씁니다: VisitKorea 장소 페이지와 VisitKorea 기사(안동 여행 가이드 2026년 5월 갱신, 수원 2026년 4월, 전주 2025년 7월), 수원문화재단 영문 페이지(요금, 해설, 오시는 길, 화성행궁 소개), 전주 한옥마을 공식 영문 페이지(현황, 명소, 교통), Wikipedia(역사 배경만), Wikivoyage. UNESCO 사이트는 403이라 열지 못했고 출처에 넣지 않았습니다.
- **칸 수(정직하게)**: 새 12곳 84칸 중 Checked 48 / to verify 25 / 데이터 없음 11. 칸별(Checked/to verify): 운영시간 5/2, 휴무 9/0, 요금 9/1, 교통 10/2, 소요시간 0/12, 추천 시간대 5/6, 팁 10/2. 전체 사이트는 364칸 중 222 / 112 / 30.
- 출처끼리 어긋나 to verify로 둔 것: 화성행궁 운영시간(VisitKorea 11–2월 17:00 vs 재단 연중 18:00), 경기전 운영시간(VisitKorea 계절별 vs 전주시 10–18시), 봉정사 요금(VisitKorea 2,000원, 사찰 확인 못 함), 풍남문 건립 연도(VisitKorea 1734 vs 전주시 1389·1768, 본문은 전주시 기준이고 메모에 남김). 팔달문 VisitKorea 페이지는 옛 성곽 요금(1,000원)을 싣고 있어, 재단과 VisitKorea 화성 페이지의 "무료"를 쓰고 메모로 밝혔습니다.
- 생성물: 장소 페이지 12개, 지역 페이지 3개, 허브·사이트맵·상단 내비(7개 지역), OG 카드 15장(`og.html` 지역색, 긴 이름 글자 크기 자동 축소, 허브 카드 개수·지역명 데이터 기반).
- `korea.html`·`korea.js`·`data/i18n.js`: 스토리 7장(경로: 서울→수원→안동→경주→부산→전주→제주), 지역별 추천 3곳(JA/ZH 이름·설명 추가, 원어민 검수 전), 장 링크의 "all 10 places"를 실제 개수로, "4 regions · 40 treasures" 같은 고정 숫자를 7·52로 바꾸고 빌드가 데이터와 대조합니다.
- `scripts/build-pages.js` 새 검사: 지역마다 `korea` 모델에 같은 색 고원이 있는지, 4곳 이상인지, `korea.js` ROUTE에 빠짐없이 있는지, i18n 장·추천 3곳(자기 지역)이 있는지, 지역·장소 OG 파일이 있는지, 정문 문구의 지역·장소 수가 데이터와 같은지. 기존 검사(보이는 TODO 토큰, 칸별 출처, 제목 길이 등) 모두 통과. `check-hangul.js`(새 이름 6개 RR 추가), `romanize.test.js` 통과.
- 브라우저 확인(헤드리스 Chromium, 1440×900·390×844): heritage.html 지도와 수원·전주·안동 슬라이드, korea.html 스토리·컬렉션(EN/JA), 지역 3곳, 새 장소 12곳, 기존 페이지 표본(서울·부산 지역, 겨울, 한글, 엽서, 허브, og.html) 콘솔 에러 0건, HTTP 4xx 0건.

| 지도 데스크톱 | 지도 모바일 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-01-atlas-map-desktop.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-02-atlas-map-mobile.png) |

| 정문 스토리 7장 | 안동 지역 모바일 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-03-story-map-desktop.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-04-region-andong-mobile.png) |

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-05-place-hahoe-facts-desktop.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-06-atlas-jeondong-desktop.png)

### 다음 단계
- to verify 25칸 확인. 우선순위: 소요시간 12칸(현장 기준), 화성행궁·경기전 운영시간 충돌, 봉정사 요금, 병산서원 운영시간·요금(VisitKorea에 없음).
- 지역당 4곳 → 6곳: 수원 화성박물관·화서문, 전주 오목대·전주향교, 안동 월영교·부용대(사실 조사 후).
- 계절 페이지에 새 장소 추천 추가(화성 가을 문화제, 하회 선유줄불놀이 일정은 이미 출처 확보).
- 한글 레슨: 새로 읽을 수 있는 이름 6개가 퀴즈 풀에 들어갔으니 실제 레슨 화면에서 길이 확인.
- 원어민 검수: JA/ZH 새 문구 9곳 + 지역 3곳.
- 실기기에서 지도 라벨 재확인(특히 375px 이하).

### KPI (모든 수치는 가정)
| 지표 | 목표 (가정) | 측정 |
|---|---|---|
| 새 15개 페이지 자연 검색 유입 | 출시 3개월 후 월 2천 세션 (가정) | Search Console, `/regions/suwon` 등 |
| 근교 지역 페이지의 예약 카드 클릭률 | 3% (가정, 시내 지역 2%보다 높게 잡음) | `affiliate_click` (`data-slot="region:suwon:…"`) |
| 정문 스토리 완주율(7장 끝까지) | 25% (가정) | `chapter_view` 7번째 장 / 스토리 진입 |
| 새 장소 엽서 비중 | 엽서의 15% (가정) | `postcard_download`의 장소 키 |

### 리스크
- **얇은 콘텐츠**: 지역당 4곳이라 "Things to do in Andong" 같은 목록형 검색에서 10곳짜리 경쟁 페이지보다 약할 수 있습니다.
- **사실 신선도**: 버스 번호(안동 급행2·210·풍천2, 수원 11·13·13-4)와 하회 공연 시간은 자주 바뀝니다. VisitKorea 기사도 "갱신 시점 이후 다를 수 있다"고 적고 있습니다.
- **지도 정확도**: 수원 고원을 약 7km 옮겨 그렸습니다. 예술적 지도라는 점을 푸터 문구("모델은 예술적 해석")가 덮지만, 지도 위치 자체에 대한 별도 고지는 없습니다.
- **스토리 길이**: 4장→7장으로 길어져 모바일 이탈이 늘 수 있습니다(측정 전).
- **성능**: 모델 12개 추가. 렌더 시간(프레임당 ms)과 삼각형 수는 재지 않았습니다. 헤드리스에서 눈에 띄는 끊김은 없었습니다.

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

## 6라운드: Korea in ASCII Live, 키오스크·사이니지 모드 (direction/kiosk-signage)

`direction/launch-rc2`에서 시작. 사이트를 B2B로도 팔 수 있게, 호텔 로비·공항 도착장·관광안내소·해외 K-컬처 행사 화면에 띄우는 전체 화면 모드(`kiosk.html`)와 영업용 한 장짜리 페이지(`partners/kiosk.html`)를 만들었습니다. 아래 숫자는 모두 **가정**입니다.

### 컨셉·타깃

- **한 줄**: "로비 화면에 한국 문화유산이 돌아가고, QR 한 번이면 손님 폰에 방문 가이드가 열린다."
- **사는 사람(B2B)**: 외국인 투숙객이 많은 서울·부산·제주 호텔(컨시어지/로비 사이니지 담당), 공항·항만 도착장 운영사, 지자체·관광안내소, 해외에서 한국 주간·K-컬처 행사를 여는 기관과 대행사. (어느 곳과도 아직 접촉하지 않았습니다.)
- **보는 사람(B2C)**: 막 도착했거나 일정 짜는 외국인 여행자. EN/日本語/中文/ไทย 제목이 번갈아 나와 걸음을 멈추게 하고, 폰으로 장소 가이드(운영시간·가는 법·택시용 한글 이름)를 가져갑니다.

### 트래픽 메커니즘

- **화면 = 오프라인 유입 채널**: 화면마다 장소 QR이 12초(설정 6–120초)씩 바뀝니다. QR은 `places/<key>.html?utm_source=kiosk&utm_medium=qr`로 가서, 분석 연결 후 화면별 스캔 수를 셀 수 있습니다. 이 유입은 검색 순위와 무관하게 생깁니다.
- **영업 페이지 검색어(B2B, 가정)**: "hotel lobby digital signage content", "digital signage content Korea tourism", "tourist information centre display Korea", "Korea week event screen", "K-culture festival display", 일본어 "韓国 観光 サイネージ コンテンツ", 한국어 "호텔 로비 사이니지 콘텐츠", "외국인 관광객 안내 키오스크". `partners/kiosk.html`은 sitemap에 넣고 모든 가이드 페이지 푸터에서 링크합니다.
- **아웃바운드 채널(가정)**: 호텔 컨시어지·마케팅 담당 LinkedIn/이메일 아웃리치, 사이니지 CMS 업체(웹페이지 앱 지원) 파트너 목록, 관광 박람회·해외 한국 행사 대행사. 데모는 URL 하나라 영업 메일에 바로 붙일 수 있습니다(`kiosk.html?region=busan&lang=ja&orientation=portrait`).
- **2차 확산**: 로비에서 스캔한 사람이 장소 페이지 → 엽서·한글 배우기로 이어지는 기존 루프를 그대로 탑니다.

### 수익 모델 (가격 미정, 모두 자리표시자)

1. **화면당 월 라이선스**: Lobby loop / Touch point 두 등급. 가격은 화면에 "Pricing on request"만 보이고, `KIOSK_PRICE_TODO`는 `?sponsor=1`에서만 보입니다.
2. **이벤트 판(1회 요금)**: 행사용 재생목록, 개최국 언어 고정, 장소 3D ASCII 모델 신규 제작(별도 견적; `.claude/skills/heritage-ascii` 절차로 만들 수 있음).
3. **나중**: 지자체·관광 기관이 자기 지역을 재생목록 앞에 두는 스폰서 슬롯(아직 구현하지 않음).
- 문의처는 `PARTNER_CONTACT_TODO`(숨김). 화면에는 "contact details coming soon"만 나옵니다.

### 비주얼

- 검은 배경 위 3D ASCII 모델(기존 heritage3d.js 렌더러를 그대로 씀, 약 150열), 지역 색(서울 빨강·경주 노랑·부산 파랑·제주 초록)으로 지역명·한글 이름·진행선·QR 화살표를 칠합니다.
- 제목은 회전 언어 + 한글을 크게. 번역이 없는 장소는 영어로 보여 주고 `lang="en"`을 달아 화면 읽기 프로그램도 맞는 언어로 읽습니다.
- QR은 휴대폰 카메라가 가장 잘 읽는 흰 바탕 검은 모듈, 조용한 여백 3칸.
- 번인 방지: 화면 전체가 8분 주기로 몇 픽셀씩 천천히 움직이고, 모델은 계속 돕니다.

### 구현한 것

- `kiosk.html` + `kiosk.js` + `kiosk.css`: 스크롤 없는 전체 화면. 어트랙트 루프(자동 넘김, 진행선, 크로스페이드), 언어 회전 EN→日本語→中文→ไทย(장소마다 하나), 탭하면 장소 카드(큰 QR, "scan to read on your phone", 언어 버튼, 이전/다음, 장소 목록), 60초 무입력이면 카드 닫고 루프 복귀. 키보드로도 조작(Tab→Enter로 카드, ←/→, Esc). 세로(1080×1920)·가로(1920×1080)는 화면 비율을 따르고 `orientation`으로 고정. `noindex`, sitemap 제외.
- URL 설정: `region`(지역 10곳, 기본은 JA/ZH 이름이 있는 하이라이트 12곳), `lang`(고정), `orientation`, `interval`(6–120초로 제한), `brand`(40자, `*_TODO`가 들어가면 표시 안 함: `brand=HOTEL_NAME_TODO`는 화면에 안 나옴).
- 오프라인: 필요한 스크립트가 모두 페이지에 있고 QR도 브라우저에서 만듭니다. 로드 후 네트워크 요청 0건을 헤드리스 Chromium으로 확인. 가능한 브라우저에서는 Wake Lock으로 화면 꺼짐 방지.
- 언어: EN/JA/ZH 제목·설명은 기존 `data/i18n.js` 그대로. 태국어 장소 데이터는 없어서 ไทย 회차는 안내 문구(스캔·터치·버튼)만 태국어이고 장소 이름은 영어입니다. JA/ZH/TH 키오스크 문구 5개씩은 새로 썼고 원어민 검수 전입니다(코드에 `shortcut:` 표시).
- `partners/kiosk.html`(빌드 생성, 색인 대상): 소개, 화면에서 보이는 것 6칸, 패키지 3개(가격 숨김), 설치 5단계, URL 설정 표(값은 kiosk.js에서 읽어 생성), FAQ(데이터 수집 없음, 사실 확인 방식, 언어, 테스트한 하드웨어 = 데스크톱 Chromium뿐이라고 명시).
- 빌드 검사 추가(`scripts/build-pages.js`): kiosk.js를 vm으로 불러 설정 파싱(기본값, 잘못된 값, 범위 제한, TODO 브랜드 숨김), 재생목록, 언어 대체(영어로 떨어질 때 `nameLang`이 `en`인지), UI 문구 빠짐, QR URL 형식, kiosk.html에 외부 리소스·`fetch` 없음, 스크립트 목록, 영업 페이지의 숨긴 가격·데모 링크·푸터 링크. 보이는 TODO 검사에 kiosk.html 추가(영업 페이지는 생성 페이지라 이미 포함).

검증: `node scripts/build-pages.js`, `check-hangul.js` 통과. 헤드리스 Chromium으로 kiosk 1920×1080, 1080×1920, 1440×900, 390×844(어트랙트 + 카드), `lang=ja/zh/th`, `region=busan/jeju`, `brand=HOTEL_NAME_TODO`, 자동 넘김 3회(언어 회전 en→ja→zh→th 확인), 키보드 흐름, 영업 페이지 1440/390(`?sponsor=1` 포함), 장소 페이지·korea.html 회귀. 콘솔 에러 0건.

| | |
|---|---|
| 가로 1920×1080 (brand 표시) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-1-kiosk-landscape.png) |
| 세로 1080×1920, 부산·日本語 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-2-kiosk-portrait-busan-ja.png) |
| 터치 카드 (가로, ไทย) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-3-kiosk-touch-card.png) |
| 터치 카드 (세로, 제주) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-4-kiosk-touch-card-portrait.png) |
| 휴대폰 390px 카드 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-5-kiosk-mobile-card.png) |
| 영업 페이지 partners/kiosk.html | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-6-partners-desktop.png) |

### 다음 단계

- **실기기 테스트**: 사이니지 플레이어·스마트 TV·키오스크 태블릿에서 프레임률과 24시간 연속 구동(메모리) 확인. 지금은 데스크톱 Chromium만.
- **QR 판독 테스트**: 2–3m 거리, 로비 조명에서 실제 폰으로 스캔. 이번에 jsQR 디코딩 검사는 하지 못했습니다(설치 안 됨). 렌더러는 heritage.html과 같은 vendor/qrcode.js.
- **재시작 후 오프라인**: 서비스 워커로 캐시하면 브라우저가 재시작돼도 네트워크 없이 뜹니다(현재는 첫 로드에 네트워크 필요라고 영업 페이지에 명시).
- **번역**: JA/ZH/TH 원어민 검수, 태국어 장소 이름·설명 추가, 하이라이트 밖 장소의 JA/ZH 이름.
- **운영 기능**: 야간 절전 시간표, 원격 재생목록, 화면별 `utm_content`(장소/호텔 구분), 영업 페이지의 링크 만들기 폼.
- **가격·계약**: `KIOSK_PRICE_TODO`, `PARTNER_CONTACT_TODO`, 라이선스 약관, VisitKorea 명칭·링크 사용 확인.

### KPI (모든 수치는 가정)

| 지표 | 목표 (가정) | 측정 |
|---|---|---|
| 파일럿 설치 화면 | 출시 6개월 안에 10대 (가정) | 계약 수 |
| 화면당 하루 QR 스캔 | 5회 (가정) | `utm_source=kiosk` 세션 / 화면 수 |
| 스캔 → 장소 페이지 체류 30초 이상 | 50% (가정) | 분석 도구 |
| 파일럿 → 유료 전환 | 30% (가정) | 계약 |
| 영업 페이지 → 문의 | 방문의 2% (가정) | 문의 수 / 페이지뷰 |

### 리스크

- **스캔이 안 일어날 수 있음**: 로비 화면은 지나치는 화면입니다. 스캔율이 낮으면 화면당 가치가 없습니다. 파일럿에서 먼저 측정.
- **하드웨어 편차**: 저사양 사이니지 플레이어에서 3D ASCII가 끊길 수 있습니다(약 150열, 최대 30fps로 제한해 둠).
- **번인**: OLED 화면에서 고정 요소(로고·QR 테두리)가 장시간 남을 수 있습니다. 드리프트는 완화일 뿐이라 실기기 확인 필요.
- **사실 정확성**: QR로 가는 장소 페이지에 "to verify" 항목이 남아 있습니다. 호텔 이름을 걸고 틀린 정보가 나가면 B2B 신뢰가 떨어집니다.
- **번역 품질**: 키오스크 문구 JA/ZH/TH는 미검수. 공공 장소에 걸리는 글이라 출시 전 검수 필수.
- **조달·승인**: 공항·공공기관은 화면 콘텐츠 승인 절차가 길 수 있습니다(확인 전).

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
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-1-food-busan-desktop.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-2-food-dish-order-desktop.png) |

| 서울 (모바일) | 주문 카드 (모바일) | 자갈치 "Eat nearby" (모바일) |
|---|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-3-food-seoul-mobile.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-4-food-order-mobile.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-6-place-eat-nearby-mobile.png) |

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r6-5-food-hub-desktop.png)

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

## RC3 (direction/launch-rc3)

`direction/launch-rc2`에서 시작해 `direction/more-regions` → `direction/kiosk-signage` → `direction/food-guides` 순서로 합쳤습니다. 앞의 둘은 충돌 없이 합쳐졌고(키오스크 합친 뒤 재생성한 페이지 16개는 따로 커밋), 음식 가이드에서 `heritage3d.js`(새 지역 모델 + 음식 모델 둘 다 유지), `scripts/build-pages.js`(머리 주석, write 호출, sitemap: `food/`와 `partners/kiosk.html` 둘 다), `site.css`(파트너 + 음식 스타일 둘 다), 이 문서(6라운드 두 절 순서대로)가 충돌해 양쪽을 모두 살렸습니다.

### 들어간 것
- 7개 지역·52개 장소(수원·전주·안동 추가), 키오스크/사이니지 모드(`kiosk.html`)와 영업 페이지(`partners/kiosk.html`), 음식 가이드 4개 지역 + 허브(`food/`, 요리 20개).
- 생성 결과: 장소 페이지 52 + 허브, 지역 7, 계절 5 + 허브, 음식 4 + 허브, 파트너 1 = 72쪽, sitemap 76개 URL.

### 고친 것 (심사 지적)
- **a. 음식 페이지는 음식 데이터가 있는 지역만**: `FOOD_RS`(= `FOOD_REGIONS`에 있는 지역)로만 음식 페이지 생성, 5–8개 요리 assert, sitemap, 음식 허브, "What to eat elsewhere", 지역 페이지의 "What to eat in X" 블록을 돌립니다. 수원·전주·안동은 음식 페이지와 링크가 없다는 것을 빌드 assert로 확인. (전에는 `suwon: needs 5-8 dishes`로 빌드가 멈춤.)
- **b. 자갈치 회 '어디서'**: 출처(visitbusan.net uc_seq=412)가 뒷받침하는 내용만 남김: 활어 수조, 바다가 보이는 회 식당, 가게마다 다른 상차림비(가격 먼저 물어보기). 1층 수조·2층 식당 구조 같은 출처에 없는 설명은 뺌.
- **c. 키오스크 일본어 줄바꿈**: 스캔 문구에 줄바꿈 지점(U+200B)을 넣고 `.scan`에 `word-break: keep-all`, JA/ZH 전체에 `line-break: strict`. 1080×1920 세로에서 "スマートフォンで / スキャンしてガイドを読む"로 끊김 확인. 빌드 assert 추가.
- **d. 해동 용궁사 1376년**: 사실이 아니라 사찰 전승으로 표시. EN "Founded 1376 according to temple tradition", KO "사찰 전승상 1376년 창건", JA "寺伝では1376年創建", ZH "据寺院传说创建于1376年". TH는 따로 번역이 없어 EN 문구로 나옵니다. 장소 페이지·키오스크·정문 스토리 모두 같은 데이터에서 나옴. 빌드 assert 추가.
- **e. 지도 한글 라벨 대비**: heritage.html 지도의 지역 라벨에 어두운 헤일로, 한글 보조 라벨에 반투명 어두운 배경을 넣어 고원 위의 수원·안동도 읽힘. 390px에서 GYEONGJU 라벨(위 297px)과 안동 라벨(아래 272px)이 25px 떨어져 겹치지 않음을 측정.
- **f. 키오스크 재생 목록**: 기본 재생 목록(추천 21곳)에 7개 지역이 모두 들어감을 assert. `?region=suwon`은 4곳(화성, 행궁, 팔달문, 방화수류정)을 돎(화면 "01 / 04"). 새 지역 색(보라·분홍·청록)을 키오스크 CSS에 추가, 파트너 페이지 설명은 "지역당 4–10곳"으로 수정.

### 확인한 숫자
- 장소 방문 정보: 확인 222 / 확인 필요 112 / 데이터 없음 30 (364칸 중).
- 음식 '어디서': 확인 12 / 확인 필요 8 (요리 20개), "근처" 링크 확인 4.
- 빌드 자체 검사 전부, `check-hangul.js`, `romanize.test.js` 통과.
- 헤드리스 Chromium: korea.html(1440, 390; 수원·전주·안동 챕터), heritage.html 지도(1440, 390), regions/suwon.html, places/hahoe.html(390), places/yonggungsa.html, food/busan.html, food/index.html, kiosk.html(1920×1080 가로, `?region=suwon&lang=ja&orientation=portrait` 1080×1920, 부산 JA·ZH 카드), partners/kiosk.html: 콘솔 에러 0, 4xx 응답 0.

| | |
|---|---|
| 지도 라벨 390px | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-1-atlas-mobile-labels.png) |
| 정문 수원 챕터 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-2-korea-suwon-chapter.png) |
| 키오스크 수원·JA 세로 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-3-kiosk-suwon-ja-portrait.png) |
| 키오스크 용궁사 카드 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-4-kiosk-yonggungsa-tradition.png) |
| 부산 음식: 회 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-5-food-busan-hoe.png) |
| 음식 허브 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc3-6-food-hub.png) |

### 사람이 확인할 것
- [ ] JA/ZH/TH 키오스크 문구와 용궁사 전승 문구 원어민 검수(특히 ZH "据寺院传说").
- [ ] 음식 '어디서' 확인 필요 8건과 장소 방문 정보 확인 필요 112건.
- [ ] 수원·전주·안동 음식 데이터를 넣을지 결정(넣으면 `FOOD_REGIONS`에 소개문 + 요리 5–8개 + `og/food-<지역>.jpg`).
- [ ] 키오스크 실기기(사이니지 플레이어, TV, 태블릿)에서 일본어 줄바꿈·성능·번인 확인. 테스트는 데스크톱 Chromium뿐.

## R8 모델 개선 (direction/visual-models)

시각 QA에서 "무엇인지 안 읽힌다"고 지적된 3D ASCII 모델을 다시 만들었습니다. 저폴리 ASCII 스타일과 팔레트는 그대로이고, 썸네일(약 120px)과 히어로 크기에서 한눈에 알아보는 것이 목표입니다.

- **성산일출봉**: 물 위의 성곽 블록 → 바다에서 솟은 넓은 응회암 분화구. 사발 모양 분화구와 들쭉날쭉한 옅은 테두리, 초록 분화구 바닥, 골이 진 해안 절벽, 서쪽의 낮은 초록 목(육지 연결부)과 흰 파도. 둥근 바다판으로 바꿔 분화구가 화면을 채우고, 시점을 높여(pitch 0.62) 분화구 안이 보입니다.
- **돌하르방**: 체스 룩 두 개 → 낮은 받침 위의 하르방 한 기. 넓은 챙과 높은 버섯 모자, 튀어나온 눈(검은 눈동자), 넓은 코, 한 손은 높고 한 손은 낮게 배 위에 얹은 두 손. 몸은 다공질 현무암, 튀어나온 부분은 한 톤 밝게. 정지 썸네일 각도(yaw 0.7)에서 얼굴이 정면으로 보이게 돌려 놓았습니다. `hareubang()` 헬퍼를 고쳤으므로 성읍민속마을·제주목 관아의 작은 하르방도 같이 바뀝니다(차이는 미미).
- **갈치**: 판자 → 어두운 긴 접시 위에 S자로 누운 통갈치 한 마리. 뾰족한 머리와 큰 눈, 튀어나온 아래턱, 은빛 몸통에 밝은 옆줄, 노란 등지느러미, 구운 자국, 실처럼 가늘어지는 꼬리, 레몬과 잎.
- **어묵**: 건물 → 손잡이 달린 스테인리스 냄비의 국물에 꽂힌 꼬치 6개. 꼬치마다 지그재그로 접힌 어묵 띠, 김은 페이지의 steam 효과.
- **씨앗호떡**: 랜턴·항아리 → 반으로 접혀 위가 벌어진 납작한 호떡이 짧은 종이컵에 꽂혀 있고, 벌어진 틈에 씨앗·견과가 수북. 바삭한 테두리와 갈색 반점.
- **전주 한옥마을**: 추상 블록 → 처마가 맞닿게 붙은 기와 한옥 12채와 ㄱ자 별채, 가운데 골목, 뒤편 오목대 정자와 소나무. 시점을 높여 기와지붕 군락이 화면을 채웁니다. 지도(korea 모델)의 전주 고원은 다른 지역과 같은 색 도장 방식이라 바꾸지 않았고, 전주 지역 페이지의 한옥마을 썸네일이 이 모델입니다.
- **신규 지역 나머지 11개 검토**: 넓고 평평한 바닥이 화면을 먹고 바닥이 "____" 줄무늬로 나오던 4개를 손봤습니다. 화성(바닥을 줄여 성벽·공심돈이 커짐), 하회(물돌이 반도를 작게 모아 강 굽이·초가와 기와집·부용대가 한 화면에), 병산서원·도산서원(바닥 축소, 시점 상향). 이 4개는 `edge: 0.08`로 평지 줄무늬 대신 음영이 나옵니다. 행궁·팔달문·방화수류정·경기전·전동성당·풍남문·봉정사는 대상이 이미 읽혀서 그대로 뒀습니다.
- **버그 수정**: `roof()`에서 처마 꼭짓점의 부동소수 오차로 `pow(음수)` → NaN이 되어 모델 전체가 사라질 수 있던 문제(폭이 딱 떨어지지 않는 한옥에서 재현). 0으로 고정.
- **헬퍼 추가**: `surf(m, nu, nv, P(u, v), colAt)` 매개변수 곡면(갈치 몸통, 어묵 띠, 호떡 반쪽). SKILL.md 헬퍼 표에 추가.

전후 비교: 각 PNG에는 실제 페이지에서 찍은 히어로(places/<key>.html 또는 food/<region>.html), 썸네일(korea.html 컬렉션 타일 또는 food/index.html), 썸네일을 120px로 줄인 것이 함께 있습니다. 1440×900, `prefers-reduced-motion`으로 회전을 멈추고 Math.random을 고정해 같은 각도·같은 김에서 찍었습니다. BEFORE는 손대지 않은 direction/launch-rc3 체크아웃입니다.

| 모델 | 전 | 후 |
|---|---|---|
| 성산일출봉 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-seongsan-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-seongsan-after.png) |
| 돌하르방 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-dolhareubang-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-dolhareubang-after.png) |
| 갈치 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-galchi-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-galchi-after.png) |
| 어묵 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-eomuk-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-eomuk-after.png) |
| 씨앗호떡 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-ssiathotteok-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-ssiathotteok-after.png) |
| 전주 한옥마을 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-jeonjuhanok-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-jeonjuhanok-after.png) |
| 수원 화성 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-hwaseong-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-hwaseong-after.png) |
| 하회마을 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-hahoe-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-hahoe-after.png) |
| 병산서원 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-byeongsan-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-byeongsan-after.png) |
| 도산서원 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-dosan-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-dosan-after.png) |
| 성읍민속마을(하르방 헬퍼) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-seongeup-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-seongeup-after.png) |
| 제주목 관아(하르방 헬퍼) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-mokgwana-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8m-mokgwana-after.png) |

### 사람이 확인할 것
- [ ] 외국인 몇 명에게 120px 썸네일만 보여 주고 이름을 맞히는지(특히 성산일출봉, 씨앗호떡). 히어로는 여전히 어둡고 글리프가 촘촘해 세부가 약합니다.
- [ ] 돌하르방 얼굴은 정지 썸네일 각도에 맞춰 돌려 놓았습니다. 회전 중 뒷모습은 모자와 몸통만 보입니다.
- [ ] 갈치는 통구이 한 마리입니다. 식당에서 흔한 토막구이를 원하면 바꿔야 합니다.

## R8 레이아웃 개선 (direction/visual-layout)

비주얼 QA에서 나온 배치·여백 문제만 고쳤습니다. 3D 모델 형태(heritage3d.js)는 건드리지 않았고 CSS와 배치 JS만 바꿨습니다. 전후 사진은 같은 뷰포트·스크롤 위치에서 direction/launch-rc3(전)와 이 브랜치(후)를 찍었습니다.

### 고친 것
1. **키오스크 터치 카드 (kiosk.html)**: 카드를 한 그리드로 다시 짰습니다. 가로(1920×1080)는 왼쪽 절반이 모델, 오른쪽에 글·QR·언어 버튼, 맨 아래 장소 칩. 세로(1080×1920)는 모델이 화면 폭 전체, 그 아래 글과 QR이 나란히. 모델 상자 587×652 → 879×906(가로), 972×877 → 1080×1122(세로). 장소 칩 줄은 가로 스크롤 그대로 두고, 가려진 칩이 있는 쪽 가장자리만 흐리게(첫·끝 칩은 흐려지지 않음), 선택한 칩은 가운데로 옵니다. 세로에서 이름이 단어 중간에서 끊기지 않게 글자 크기를 맞췄습니다(7개 지역 × 4개 언어 전부 측정).
2. **정문 스토리 모바일 (korea.html, 390×844)**: 카드가 화면 아래에 붙어 있고(sticky), 모델은 레일과 카드 윗변 사이에 그립니다. 활성 카드는 "화면에 올라온 마지막 카드"로 정하고, 넘겨준 카드는 사라져 다음 모델을 가리지 않습니다. 데스크톱은 그대로.
3. **정문 히어로**: 390에서 모델 상자가 시즌 배지 위에서 끝남(배지 뒤로 기단이 들어가지 않음). eyebrow는 `text-wrap: balance`로 "TREASURES"만 홀로 남지 않음. 1024에서 열린 메뉴를 4열 한 띠 + 언어 버튼 옆으로 바꿔 메뉴가 157px에서 끝나고 시즌 배지(248px)를 자르지 않음.
4. **지도 (heritage.html)**: 폰에서 지도 상자를 화면보다 넓게(1.3배) 잡아 반도가 폭을 채움. 라벨은 화면 안으로 고정, 제주 라벨은 폰에서 섬 아래(`labelPhone: 'below'`)로 가서 전주 라벨과 겹치지 않고 반도 위에 앉지 않음. 데스크톱 지역 확대 지점을 위로 올려 전주 고원이 페이지 점(pager) 위에서 끝남.
5. **지역 페이지**: 폰에서 'N heritage sights' 썸네일을 글 위 전체 폭(16:9)으로, 썸네일은 전부 조금 더 밝게. 계절 카드는 그 지역(장소)에 데이터가 있을 때만 지역 문구, 없으면 "No winter highlight listed for Jeonju; see where Korea shines this season."처럼 중립 문구 + 계절 페이지 링크(전주 페이지에 "Snow on Hallasan"이 나오지 않음을 빌드 assert로 확인).
6. **장소 페이지**: 'Plan your visit'은 짧은 항목(소요 시간·좋은 때)이 같은 높이로 한 줄, Tips는 항상 전체 폭 한 줄. 폰 2열 카드 그리드에서 홀수 마지막 카드는 전체 폭(썸네일 옆에 글)으로 빈 칸이 생기지 않음.
7. **파트너 페이지 히어로**: 부제 줄간격 1.6 → 1.3, 부제와 본문 사이 0 → 16px(장소·음식 페이지의 같은 구조에도 적용).

### 확인
- `node scripts/build-pages.js`, `check-hangul.js`, `romanize.test.js` 통과, 72쪽 재생성.
- 헤드리스 Chromium으로 아래 전후 사진을 찍고 전부 직접 확인. 데스크톱 정문 스토리·지도(1440)도 회귀 없음 확인.

| | 전 | 후 |
|---|---|---|
| 1 키오스크 카드 가로 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-1-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-1-after.png) |
| 1 키오스크 카드 세로 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-1p-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-1p-after.png) |
| 2 스토리 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-2-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-2-after.png) |
| 2 스토리 390 (+300px) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-2b-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-2b-after.png) |
| 3 히어로 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-3-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-3-after.png) |
| 3 히어로 1024 메뉴 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-3t-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-3t-after.png) |
| 4 지도 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-4-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-4-after.png) |
| 4 전주 1440 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-4r-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-4r-after.png) |
| 5 전주 목록 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-5-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-5-after.png) |
| 5 전주 계절 1024 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-5s-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-5s-after.png) |
| 6 경복궁 계획 1024 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-6-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-6-after.png) |
| 6 전동성당 More to see 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-6m-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-6m-after.png) |
| 7 파트너 히어로 1440 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-7-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/r8l-7-after.png) |

### 남은 것
- 키오스크 세로에서 납작한 모델(예: 화성행궁)은 모델 상자 위아래에 여백이 남습니다. 모델 크기는 한 바퀴 돌 때의 최대 폭에 맞춰지므로(heritage3d.js), 상자를 키워도 폭이 한계입니다. 모델 쪽 맞춤 방식을 바꾸면 해결.
- 모바일 스토리에서 카드가 바뀌는 순간(다음 카드가 아래에서 올라오는 동안)에는 다음 카드 아래쪽이 잠깐 화면 밖에 있습니다.

## RC4 (direction/launch-rc4)

`direction/launch-rc3`에 R8 두 갈래(`direction/visual-models`, `direction/visual-layout`)를 합쳤습니다. 충돌은 이 문서뿐이었고(두 R8 절 모두 유지), 코드 충돌은 없었습니다. 다시 빌드해도 생성 HTML은 바뀌지 않았습니다(모델 변경은 heritage3d.js 안에서만 그려지므로).

### 확인
- `node scripts/build-pages.js`(72쪽 + 사이트맵), `check-hangul.js`, `romanize.test.js` 통과.
- 콘솔 오류 0건(헤드리스 Chromium, 포트 8915): korea, heritage, regions/jeonju, places/seongsan, places/dolhareubang, food/busan, food/jeju, partners/kiosk를 390×844와 1440×900에서 끝까지 스크롤. kiosk.html은 1920×1080과 1080×1920에서 기본·`?region=jeju`·`?region=jeonju`로 터치 카드를 열고 넘겨 봄.
- 바뀐 모델 12개가 새 레이아웃 안에서 보이고 잘리지 않음(캔버스의 밝은 픽셀 범위로 측정, 모두 0–1 안): 장소 히어로 9개(390·1440), 음식 히어로 3개(어묵·씨앗호떡·갈치), korea.html 컬렉션 타일, 전주 지역 페이지 한옥 썸네일, 키오스크 카드 가로(모델 상자 879×906)·세로(1080×1122). 어묵·씨앗호떡은 김이 캔버스 위 끝까지 올라가는데, 모델 몸체는 다 들어옵니다.
- 레이아웃 수정이 그대로 유지됨: 390 히어로 모델이 시즌 배지 위에서 끝남, 390 스토리 모델이 붙어 있는 카드 위에 그려짐(새 화성 모델 포함), 390 지도 라벨 7개가 화면 안에 있고 제주 라벨은 섬 아래, 전주 페이지에 'Snow on Hallasan' 없음·중립 문구 있음, 장소 'Plan your visit'은 두 칸 + Tips 전체 폭, 파트너 부제 줄간격 1.3·간격 16px.

| | |
|---|---|
| 키오스크 세로 카드: 성산일출봉 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc4-1-kiosk-portrait-seongsan.png) |
| 키오스크 가로 카드: 전주 한옥마을 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc4-2-kiosk-landscape-jeonjuhanok.png) |
| 정문 스토리 390: 수원 화성 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc4-3-story-390-hwaseong.png) |
| 장소 페이지 390: 돌하르방 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc4-4-place-390-dolhareubang.png) |

### 사람이 확인할 것
- [ ] 실기기(iPhone Safari의 sticky 카드·svh, 사이니지 플레이어)에서 모바일 스토리와 키오스크 카드. 테스트는 헤드리스 Chromium뿐.
- [ ] 밝아진 썸네일 필터(`.thumb`)와 새 모델의 조합이 너무 밝지 않은지(특히 성읍·제주목 관아처럼 밝은 픽셀이 적은 모델은 오히려 도움이 됨).
- [ ] 장소 페이지의 중립 계절 문구("No summer highlight listed for ...") 편집 검토.

## 성능 / Core Web Vitals (direction/perf-cwv)

여러 페이지가 회전하는 3D ASCII 캔버스를 동시에 돌립니다. 관광객은 중저가 폰으로 보고, 구글은 CWV로 순위를 매깁니다. 모양은 그대로 두고 느린 기기에서 덜 그리게 했습니다.

### 측정 방법
- `scripts/perf-check.js`(Playwright, 선택 실행). 전: `direction/launch-rc4` 분리 체크아웃(포트 8922), 후: 이 브랜치(포트 8921). 같은 스크립트·같은 기계.
- 두 화면 모두 CDP CPU 4배 감속. 폰 390×844 DPR 3(터치), 데스크톱 1440×900 DPR 1. 캐시 없이 새 컨텍스트, 3회 중앙값.
- LCP(5초 시점, LCP 요소 기록), CLS(입력 없는 layout-shift 합), 긴 작업 = 처음 5초의 longtask 시간 합(TBT 대용), 프레임 간격 = 5–10초 사이 가만히 둔 애니메이션의 평균 rAF 간격, 메인 스레드 사용 = 같은 5초 동안 바쁜 비율, 힙 = 10초 뒤 GC 후 JS 힙(ArrayBuffer 본체는 빠짐), 전송량 = 압축 없는 정적 서버 기준.
- 원자료: `pitch/perf-before.json`, `pitch/perf-after.json`. 헤드리스 Chromium은 GPU가 없어 캔버스를 소프트웨어로 그리므로 실제 폰보다 캔버스 비용이 크게 나옵니다. 절대값보다 전후 비교로 보세요.

### 결과 (전 → 후, 같으면 한 값)

| 페이지 | 화면 | LCP ms | CLS | 긴 작업 ms (5초) | 프레임 간격 ms | 메인 스레드 사용 % | 힙 MB | 전송 KB |
|---|---|---|---|---|---|---|---|---|
| korea.html | 390 | 172 → 208 | 0 → 0.0001 | 4872 → 2716 | 561.6 → 30.8 | 100 → 64 | 1.9 | 252 → 258 |
| korea.html | 1440 | 240 → 276 | 0.0387 → 0.0001 | 5074 → 2794 | 573 → 35.2 | 100 → 72 | 1.9 | 252 → 258 |
| places/gyeongbokgung.html | 390 | 304 → 244 | 0 | 1933 → 1971 | 48.5 → 23.2 | 100 → 64 | 1.5 | 195 → 199 |
| places/gyeongbokgung.html | 1440 | 300 → 296 | 0 | 3569 → 2711 | 61.3 → 28 | 100 → 73 | 1.4 → 1.5 | 195 → 199 |
| regions/busan.html | 390 | 304 → 260 | 0 | 531 → 471 | 16.8 → 16.6 | 78 | 1.5 | 191 → 194 |
| regions/busan.html | 1440 | 336 → 292 | 0 | 613 → 516 | 16.9 → 16.6 | 77 → 78 | 1.4 → 1.5 | 191 → 194 |
| food/busan.html | 390 | 232 → 264 | 0 | 375 → 389 | 16.6 | 78 | 1.5 | 188 → 192 |
| food/busan.html | 1440 | 308 → 292 | 0 | 4748 → 2652 | 55.4 → 23.1 | 100 → 62 | 1.5 | 188 → 192 |
| food/index.html | 390 | 208 → 216 | 0 | 357 → 261 | 16.6 | 2 | 1.5 | 186 → 189 |
| food/index.html | 1440 | 248 → 228 | 0 | 581 → 293 | 16.6 | 2 | 1.6 | 186 → 189 |
| seasons/winter.html | 390 | 200 → 212 | 0 | 533 → 609 | 41.2 → 25 | 99 → 84 | 1.5 | 189 → 192 |
| seasons/winter.html | 1440 | 224 → 272 | 0 | 785 → 881 | 39.3 → 24.8 | 99 → 80 | 1.5 → 1.6 | 189 → 192 |
| heritage.html | 390 | 92 → 88 | 0 | 283 → 285 | 16.6 | 6 | 1.4 → 1.5 | 261 → 264 |
| heritage.html | 1440 | 104 → 96 | 0 | 294 → 298 | 16.6 | 6 | 1.4 | 261 → 264 |
| hangul.html | 390 | 216 → 204 | 0 | 361 → 403 | 16.6 | 2 | 1.4 | 238 → 241 |
| hangul.html | 1440 | 252 → 248 | 0 | 785 → 762 | 30.8 → 24.8 | 91 → 83 | 1.5 → 1.6 | 238 → 241 |

- 가장 무거웠던 정문(korea.html)은 프레임 간격 약 560ms → 31–35ms, 메인 스레드 100% → 64–72%, 처음 5초 긴 작업 약 4.9–5.1초 → 2.7–2.8초. 데스크톱 CLS 0.0387 → 0.0001.
- 경복궁·부산 음식·겨울 페이지도 메인 스레드가 100%에서 내려와 입력을 받을 틈이 생겼습니다.
- 나빠진 것: 겨울 페이지 처음 5초 긴 작업 533 → 609ms(390), 785 → 881ms(1440). 첫 1초는 품질 판단을 하지 않고 최고 품질로 그리기 때문입니다. 정문 LCP는 +36ms인데, 데스크톱 LCP 요소가 로고(`a.brand`)에서 하단 `p.live` 텍스트로 바뀐 영향과 측정 편차 범위입니다. 전송량은 페이지당 +3–6KB(공용 페이싱 코드, 정문에 미리 넣은 HTML).
- LCP 요소는 모든 페이지에서 텍스트(h1, p.lede, a.brand, p.live)입니다. 캔버스는 LCP 후보가 아닙니다.

### 바꾼 것
1. **공용 페이싱 `Heritage3D.pace` (heritage3d.js)**: site.js, korea.js, heritage.js, hangul.js가 각자의 rAF 루프 맨 위에서 `tick()`을 부르고, 그렸으면 `drew()`를 부릅니다.
   - 기본은 지금과 같은 품질(DPR 최대 2, 30fps). 그린 프레임이 1초 창 평균 45ms를 넘으면 한 단계씩 내림: DPR 1.5·20fps → DPR 1·12fps·글리프 칸 20% 크게. 단계가 바뀌면 `resize` 이벤트를 보내 각 페이지가 기존 경로로 캔버스 크기를 다시 잡습니다.
   - 느린 프레임 뒤에는 그 프레임이 걸린 만큼 쉬어서, 느린 기기에서도 메인 스레드의 절반 정도는 스크롤·입력에 남깁니다(60Hz에서 한 프레임 안에 끝나는 기기에는 영향 없음).
   - Save-Data는 한 단계 낮게 시작, 동작 줄이기(prefers-reduced-motion)는 10fps(회전이 없으므로), 숨겨진 탭(document.hidden)은 그리지 않음.
   - 빌드 자체 검사(build-pages.js)에 페이싱 assert 8개: 60Hz 기기는 매 프레임 그리고 품질 그대로, 느린 창 하나당 한 단계 + resize, 마지막 단계 아래로는 안 내려감, 느린 프레임에서 그리는 시간 55% 미만, Save-Data, 기기 DPR 이하, 숨김 탭.
2. **정문 블룸**: 프레임에서 가장 비싼 호출이던 8배 고품질 확대를 "고품질로 절반 크기 → 쌍선형으로 전체"로 나눔. 같은 프레임에서 채널당 최대 2/255 차이, 시간은 약 절반(61 → 30ms, 감속 없음). 느린 단계에서는 첫 단계를 건너뜀(최대 8/255 차이, 약 1/4).
3. **프레임 루프의 레이아웃 읽기 제거**: korea.js는 매 프레임 `getBoundingClientRect`/`offsetTop`/`offsetHeight`를 읽던 것을 레이아웃 캐시(`geo`)로 바꿈. 리사이즈·언어 전환·스텝 변경·ResizeObserver 변화 때만 다시 잼. 스크롤 핸들러는 읽기를 먼저, 쓰기를 나중에. site.js·hangul.js는 캔버스 크기를 ResizeObserver로 받음. heritage.js 지도 라벨은 폭을 한 번에 읽은 뒤 씀(라벨마다 강제 레이아웃 7번 → 1번).
4. **heritage.js 지도**: 가만히 흔들리는 지도가 매 rAF(60fps) 전체 3D 렌더를 하던 것을 pace.fps(기본 30)로 제한. 스크롤·전환은 그대로 매 프레임.
5. **허브 지연 시작**: site.js의 정지 썸네일(data-spin 없음, 음식 허브 20개)은 load 뒤 유휴 시간에 시작하고, 첫 그리기는 프레임당 1개(전 2개). 히어로와 글이 먼저.
6. **CLS**: 정문에서 korea.js가 채우던 언어 버튼, 이번 달 시즌 배지, 첫 모델 이름을 빌드 때 영어로 HTML에 넣음(build-pages.js, assert 포함). 시즌 배지는 빌드한 달 기준이고 korea.js가 접속 날짜·언어로 다시 고름. 남은 0.0001은 글리프 수 숫자 폭 변화.
7. **스크립트 defer**: 생성 페이지 72개와 korea/heritage/hangul의 스크립트에 `defer`(순서 유지).
8. **예산 검사 `scripts/perf-check.js`**: 표를 출력하고 `pitch/perf-after.json` 대비 +20%(작은 값은 최소 여유: LCP 150ms, CLS 0.01, 긴 작업 150ms, 프레임 3ms, 사용률 6%p, 힙 2MB, 전송 5KB)를 넘으면 실패. 콘솔 오류가 있어도 실패. `node scripts/perf-check.js --url http://localhost:8921` (서버 먼저 실행, playwright-core 필요, 새 npm 의존성 없음). rc4에 돌리면 정문 9개 항목이 예산 초과로 실패함을 확인.

### 확인
- `node scripts/build-pages.js`(72쪽 + 사이트맵, 페이싱·정문 assert 포함), `check-hangul.js`, `romanize.test.js` 통과.
- 콘솔 오류 0건: 측정한 8쪽 × 2화면 × 3회(전·후), 정문 스토리·컬렉션 스크롤, 언어 전환, heritage.html#busan(390, 1440).
- 모양: 같은 시드·동작 줄이기로 찍은 전후 스크린샷이 데스크톱 5쌍(정문, 음식 허브, 부산 음식, 겨울, 지도)과 한글 390에서 픽셀 평균 차이 0–0.08(정문 외에는 0). 폰(390, DPR 3)은 이 서버가 느려 페이싱이 DPR 1.5로 내려가 글리프가 약간 부드러워짐(경복궁: 24 이상 다른 픽셀 2.9%). 정문 폰은 낮은 단계에서 칸 수·눈송이 배치가 달라짐.

| | 전 | 후 |
|---|---|---|
| 정문 1440 (모양 동일) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/perf-1-korea-1440-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/perf-1-korea-1440-after.png) |
| 경복궁 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/perf-2-gyeongbokgung-390-before.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/perf-2-gyeongbokgung-390-after.png) |

### 사람이 확인할 것
- [ ] 실제 중저가 안드로이드(Chrome)와 iPhone(Safari, 저전력 모드 30Hz)에서 단계가 내려가는지, 내려간 모양이 괜찮은지. 이 서버는 GPU가 없어 감속 없이도 정문이 가장 낮은 단계까지 내려갑니다. 빠른 기기에서 단계가 내려가지 않는다는 것은 Node 시뮬레이션(assert)으로만 확인했습니다.
- [ ] 실제 CWV는 현장 데이터(CrUX/Search Console)로 확인. 위 숫자는 실험실 측정입니다.
- [ ] 부산 지역·음식 페이지는 프레임이 45ms 안이라 단계가 안 내려가지만 메인 스레드를 약 78% 씁니다. 기준을 더 낮출지(빠른 폰도 내려갈 위험) 결정.
- [ ] 정문 처음 5초 긴 작업(약 2.7초, 감속 4배)은 대부분 첫 모델 생성과 판단 전 1초의 최고 품질 프레임입니다. 더 줄이려면 모델 메시를 미리 만들어 두거나 워커로 옮겨야 합니다.

## 성장 키트 (direction/growth-kit)

`direction/launch-rc4` 위에서, 유입과 공유를 위한 도구 다섯 가지를 붙였습니다. 새 npm 의존성 없음, 외부 스크립트 없음, 상업·연락처는 모두 숨긴 자리표시자(`?sponsor=1`에서만 보임).

### 1. 페이지마다 전용 OG/Twitter 카드
- 전용 이미지가 없던 페이지에 `og.html?page=<key>` 카드 8장을 추가: `og/page-home.jpg`(korea.html), `page-map`(heritage.html), `page-places`(places/), `page-postcard`, `page-hangul`, `page-kiosk`(partners/kiosk.html), `page-press`, `page-gallery`(gallery.html은 OG 태그 자체가 없었음). 계절·음식 허브는 이미 전용 카드가 있어 그대로 둠.
- `scripts/build-og.mjs`가 계절 카드와 페이지 카드도 그리도록 했고, `OG_ONLY=^page-`처럼 일부만 다시 그릴 수 있습니다(이번엔 page- 8장만 새로 그림, 기존 카드는 손대지 않음).
- assert: 사이트맵의 모든 URL(77개)이 `og/` 안에 실제로 있는 og:image를 갖고, `twitter:card=summary_large_image`이며, 두 페이지가 같은 카드를 쓰지 않음.

### 2. press.html: 보도·크리에이터 키트
- 영문 한 문단 소개(복사 버튼), 핵심 수치, 모델 PNG 8종(어두운 배경·투명, 1080×1080), 워드마크 SVG(`press/wordmark.svg`), 로고(`favicon.svg`), 색상표, 임베드 안내, 사용·출처 표기 규칙(초안), 연락처(숨김 `PRESS_CONTACT_TODO`).
- 수치는 모두 빌드가 데이터에서 셉니다: 장소 52곳·7개 지역, UNESCO 표시 18곳, 음식 20가지·음식 가이드 4개, 계절 가이드 4개, 한글 레슨 4개, 출처와 대조한 방문 정보 222칸(채워진 334칸 중).
- 모델 PNG는 `node scripts/build-press-assets.mjs <서버주소> [chromium]`이 그립니다. 고른 8개(경복궁·화성·전주 한옥마을·하회마을·불국사·석굴암·감천문화마을·성산일출봉)는 7개 지역을 모두 덮습니다(assert). 페이지 미리보기는 PNG 대신 살아 있는 캔버스라 페이지가 무겁지 않습니다.
- `embed.js`는 `direction/embed-widget`에만 있어 병합하지 않았고, 페이지에는 "coming soon"으로만 표시합니다. 이 브랜치에 embed.js가 생기면 링크가 켜집니다(assert가 그 전엔 링크를 막음).
- 사이트맵에 포함, 모든 가이드 페이지 푸터와 korea.html 푸터에 "Press" 링크.

### 3. 이메일 구독 폼 ("Get the seasonal Korea guide by email")
- 위치: korea.html 푸터, 계절 페이지 4개와 계절 허브, 음식 허브. 마크업은 build-pages.js의 `newsletterBlock()` 하나이고 korea.html에는 `<!-- newsletter:start/end -->` 사이에 찍어 넣습니다.
- 수집 안 함이 기본: `window.NEWSLETTER_ENDPOINT`(site-config.js, 지금은 빈 값)가 없으면 제출 시 "Coming soon … Nothing was sent or saved."만 보이고 네트워크 요청이 없습니다. 입력란에 `name`도 `action`도 없어서 JS가 꺼져 있어도 주소가 어디로도 가지 않습니다.
- 엔드포인트가 설정되면: 이메일·동의 체크 검사 → POST(email, consent, source) → 완료/오류 문구. dataLayer에는 결과(`coming_soon`/`sent`/`error`)만 남고 이메일은 들어가지 않습니다(브라우저에서 확인).
- 라벨, `autocomplete="email"`, 필수 동의 체크박스, `role="status"` 안내.

### 4. 분석 이벤트 표와 UTM 공유 링크
- `docs/analytics-events.md`(한·영): 이벤트 28개, 위치·시점·값, 이름 규칙, 바뀐 이름 목록.
- 이름을 `snake_case` `대상_동작`으로 통일(예: `cta_start`→`hero_start_click`, `place_postcard`→`postcard_cta_click`, `copy_korean`→`text_copy`). 아직 분석 도구가 연결되지 않아 깨지는 리포트는 없습니다.
- assert: 코드(생성 페이지, 손으로 쓴 페이지, 루트 JS)의 모든 `data-track`·`track('…')`·`event: '…'` 값이 문서 표에 있고, 표의 모든 이벤트를 코드가 실제로 보내며, 이름이 규칙(허용 동작: click/copy/share/submit/download/open/view/switch)에 맞는지. 일부러 `tileClick`을 넣어 실패하는 것도 확인.
- `share.js`의 `shareLink(url, channel)` 하나로 공유 URL을 만듭니다: 페이지 파라미터(`?n=`, `?read=`, `?lang=`)와 `#해시`는 두고, 들어온 `utm_*`는 지우고 `utm_source=share&utm_medium=native|copy`를 붙입니다. 엽서(링크 복사·웹 공유 문구), 한글 카드(공유·링크 복사), korea.html 공유·복사 버튼이 이 함수를 씁니다. 키오스크 QR의 `utm_source=kiosk`는 그대로.

### 5. 장소·음식·계절 페이지 공유 버튼
- "Share this guide ↗": 터치 기기에 Web Share가 있으면 공유 시트, 아니면 링크 복사 + "Link copied." 안내. canonical URL을 공유하므로 주소창의 다른 UTM이 따라가지 않습니다. 장소 52, 음식 4 + 허브, 계절 4 + 허브, press에 있음.

### 확인
- `node scripts/build-pages.js`(73쪽 + 사이트맵 77개 URL), `check-hangul.js`, `romanize.test.js` 통과. 빌드를 두 번 돌려도 korea.html·press.html이 바뀌지 않음.
- 헤드리스 Chromium(포트 8925), 콘솔 오류 0건(오류 상태 확인용으로 일부러 만든 500 응답은 제외): press(1440·390, 가로 넘침 없음, `../` 링크 없음, 다운로드 18개 모두 200), 구독 폼 상태 5가지(대기·준비 중·빈칸·완료·오류; 엔드포인트 없을 땐 POST 0건, 있을 땐 1건), 공유(데스크톱 복사 → `…/places/gyeongbokgung.html?utm_source=share&utm_medium=copy`, 모바일 웹 공유 → `utm_medium=native`, 엽서 링크는 `?n=Mia&m=bulguksa…&utm_source=share&utm_medium=copy`), 그 밖에 korea·hangul·heritage·gallery·partners/kiosk·places/·regions/busan·places/jagalchi·kiosk.

| | |
|---|---|
| press.html 1440 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-press-desktop.png) |
| press.html 390: 위 / 모델 / 브랜드 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-press-mobile-top.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-press-mobile-assets-h.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-press-mobile-brand-h.png) |
| 새 OG 카드: 홈 / 엽서 / 한글 / 키오스크 / 보도 | ![](../og/page-home.jpg) ![](../og/page-postcard.jpg) ![](../og/page-hangul.jpg) ![](../og/page-kiosk.jpg) ![](../og/page-press.jpg) |
| 구독 폼: 대기 / 준비 중 / 빈칸 / 완료 / 오류 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-1-idle.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-2-coming-soon.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-3-invalid.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-4-sent.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-5-error.png) |
| korea.html 푸터 폼 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-nl-korea-footer-mobile.png) |
| 공유 버튼: 장소(복사됨) / 계절 390 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-share-place-desktop.png) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/gk-share-season-mobile.png) |

### 사람이 해야 할 일
- [ ] **구독**: 메일 서비스 선택, 개인정보 처리 안내문 작성, 동의 문구 법률 검토 뒤 `site-config.js`의 `NEWSLETTER_ENDPOINT`를 채우기. 그 전까지 폼은 아무것도 보내지 않습니다. 계절마다 실제로 보낼 메일 내용도 필요(폼 문구가 "각 계절 시작 때 짧은 안내"를 약속함).
- [ ] **보도 키트**: 연락처(`PRESS_CONTACT_TODO`), 사용 조건 확정(`PRESS_TERMS_TODO`, 지금은 "Draft terms"로 표시). 소개 문단 영문 감수. 워드마크 SVG는 글꼴에 기대는 텍스트이므로 인쇄용은 아웃라인 변환 필요.
- [ ] **임베드**: `direction/embed-widget`을 합칠 때 press.html의 "coming soon"이 `embed.html` 링크로 바뀌는지 확인(embed.js 파일이 있으면 켜짐).
- [ ] **분석**: 도구를 고르면 `docs/analytics-events.md` 표를 그대로 이벤트 설정에 사용. 동의 배너 필요 여부 판단.
- [ ] 실기기(iOS Safari, Android Chrome)에서 Web Share 시트와 공유 링크 확인. 테스트는 헤드리스 Chromium에서 `navigator.share`를 흉내 낸 것뿐입니다.
- [ ] gallery.html OG 카드는 청자 모델을 씁니다. 갤러리에 지금 보이는 작품(이집트·중국·한국 5점)과 더 맞는 그림이 필요하면 바꾸기.

## RC4 다국어 (direction/i18n-rc4)

`direction/launch-rc4` 위에 `direction/i18n-rc`의 다국어 구조(ja / zh-hant / th)를 옮겼습니다. i18n-rc 브랜치는 병합하지 않았고, 코드(`scripts/build-pages.js`, `data/i18n.js`, `korea.*`, `site.*`, `data/seasons.js`)만 3-way로 옮긴 뒤 `data/locales/*.json`을 가져와 RC3/RC4 내용까지 채우고 페이지를 새로 생성했습니다(i18n-rc의 생성 HTML은 0개 사용).

### 바뀐 것
- **영어 페이지는 RC4와 같음**: 다시 생성한 영어 장소·지역·허브·계절·음식·파트너 페이지를 RC4 커밋과 비교하면 차이는 의도한 것뿐입니다(언어 전환 버튼, hreflang 주석, `&` → `&amp;`, 복사 버튼의 `data-copied`). 음식·파트너 페이지를 포함한 영어 문구, 제목, sitemap(76개 URL)은 그대로입니다.
- **새 지역 3곳·장소 12곳 번역**: 수원·전주·안동의 지역명과 짧은 소개, 12곳의 이름(일본어는 한자·관용 표기, 번체는 한자, 태국어는 음역), 시대, 짧은 소개, 그리고 **확인된 사실만** 번역(운영시간·휴무·요금·교통·추천 시기 38칸 × 3개 언어). 확인 안 된 칸과 팁은 지금처럼 영어 + "要確認 / 待確認 / รอตรวจสอบ". 영어 사실의 숫자(시간, 요금, 버스 번호, 출구, 2026년 줄불놀이 날짜)가 번역에 모두 있어야 한다는 기존 assert가 새 칸에도 그대로 걸립니다.
- **해동 용궁사**: 세 언어 장소 페이지의 시대 칸을 사찰 전승 문구로(JA "寺伝では1376年創建", ZH-Hant "據寺院傳說創建於1376年", TH "ก่อตั้ง ค.ศ. 1376 ตามตำนานของวัด"). `data/i18n.js`(정문·키오스크)와 장소 페이지가 같은 문구인지 빌드가 확인합니다.
- **계절 카드**: 그 지역·장소에 계절 추천이 없으면 RC4와 같은 중립 문구를 번역해 보여 줍니다(예: "水原の春のおすすめは掲載していません。…"). 전주 페이지에 전국 배너 문구(한라산 눈)가 나오지 않는 것을 3개 언어 모두 assert. 장소 카드가 추천 시기에 해당하면 시기만 번역하고, 영어 추천 이유는 번역하지 않아 넣지 않았습니다.
- **음식은 영어 전용**: 번역 페이지에서 음식 페이지로 hreflang을 걸지 않습니다(빌드가 hreflang 대상이 실제로 있는지 검사). "근처에서 먹기"가 있는 장소(자갈치 등)의 번역 페이지에는 `hreflang="en"` 링크 한 줄("近くで食べる（英語）…")만, 지역 페이지에는 음식 블록 없음(푸터에 "韓国で食べたい郷土料理（英語）" 링크). 상단 메뉴에 음식·푸터에 파트너(키오스크) 링크를 3개 언어로 추가.
- **상업 문구**: RC2에서 고친 "Partner offers coming soon" 문구를 3개 언어에도 적용. `PARTNER_ID_TODO`는 숨김 span 안에만 있고 `?sponsor=1`일 때만 보입니다(보이는 텍스트 `_TODO` 검사가 번역 페이지 180쪽에도 적용). 음식 투어·쿠킹 클래스 슬롯 문구도 번역해 두었지만 번역 페이지에서는 쓰이지 않습니다.
- **정문(korea.html) 繁體·ไทย**: 7개 지역·52곳 숫자, "{n}곳 모두" 문구, 새 지역 3곳의 챕터 문구와 대표 장소 9곳을 두 언어에 추가. 가이드 링크는 `/th/regions/suwon.html`처럼 그 언어 페이지로 갑니다.
- **키오스크**: 키오스크는 `data/locales`가 아니라 `data/i18n.js`를 씁니다. 대표 21곳 모두 태국어 이름이 생겨 TH 화면에서 영어 대신 태국어 이름이 나옵니다(assert: 기본 재생 목록 21곳 × ja/zh/th 이름). 키오스크에 번체 언어를 새로 넣지는 않았습니다(언어 버튼·글꼴·줄바꿈 측정이 다시 필요).
- **색인 안전장치 그대로**: `LOCALES_INDEXABLE = false`. 번역 180쪽은 noindex, sitemap 제외, 영어 페이지 hreflang은 en + x-default만. 빌드가 true/false 두 모드를 모두 메모리에서 만들어 검사합니다. 음식·파트너 페이지는 영어 전용 목록(`EN_ONLY_RELS`)으로 두 모드 모두 다른 언어 hreflang이 없음을 확인.

### 검증
- `node scripts/build-pages.js`(두 색인 모드 + 새 assert), `check-hangul.js`, `romanize.test.js` 통과. 252쪽 생성(영어 72 + 3개 언어 × 60).
- 헤드리스 Chromium(포트 8923): ja/regions/suwon, zh-hant/places/hahoe, th/places/jeonjuhanok(390), places/hwaseong(1440, 언어 전환), th/places/jagalchi, ja/places/yonggungsa, ja/places/, zh-hant/regions/andong, th/regions/jeonju, korea.html?lang=th(390, 가이드 링크가 `th/…`), korea.html?lang=zh-hant, kiosk.html?lang=th(세로·가로), food/busan, partners/kiosk, seasons/winter: 콘솔 에러 0건, 4xx 0건.

| 일본어 수원(390) | 일본어 수원 계절 카드 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-01-ja-suwon-390-top.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-01b-ja-suwon-390-seasons.png) |

| 번체 하회마을(390) | 번체 하회마을 사실 표 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-02-zh-hant-hahoe-390-top.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-02b-zh-hant-hahoe-390-facts.png) |

| 태국어 전주 한옥마을(390) | 영어 페이지 언어 전환 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-03-th-jeonjuhanok-390-top.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/i18nrc4-04-en-switcher.png) |

### 원어민 검수 목록 (새로 추가된 것, 위험한 순서)
기존 i18n-rc 목록에 아래를 더합니다. 전부 기계 보조 초안입니다.

**태국어 (th)**
- 새 지명 음역(가장 위험): ซูวอน(수원), **ช็อนจู**(전주, 태국 관광 자료는 จอนจู가 흔함), อันดง, ฮวาซอง, แฮงกุง, พัลดัลมุน, **พังฮวาซูรยูจ็อง**(방화수류정), คย็องกีจ็อน, ช็อนดง, พุงนัมมุน, **ฮาฮเว**(하회), **พย็องซันซอว็อน**(병산서원, บยองซาน?), โทซันซอว็อน, พงจ็องซา, คึงนักจ็อน(극락전), มันแดรู(만대루), ทเวกเยอีฮวาง(퇴계 이황), พระเจ้าช็องโจ(정조, จองโจ가 흔함).
- **ซ็อนยูจุลบุลโนรี**(선유줄불놀이) 음역과 날짜 표기 "2 และ 23 พ.ค." 같은 약어.
- 용궁사 "ตามตำนานของวัด": ตำนาน은 '전설'에 가까워 "ตามบันทึกของวัด"가 나은지.
- "โบสถ์คาทอลิกช็อนดง": 영어는 Cathedral이지만 주교좌가 아니라 'โบสถ์'로 씀. 왕실 존칭(ประทับ, พระบรมสาทิสลักษณ์, พระชนมายุ)이 과한지.
- 키오스크 세로 화면에서 "ยูเนสโก"가 "ยูเนส / โก"로 끊김(헤드리스 Chromium 사전에 없는 음역어). 실기기 확인.

**번체 중국어 (zh-hant)**
- **船遊繩火戲**(선유줄불놀이) 표기, 晚對樓, **豐南門**(豊/豐), 訪花隨柳亭, 八達門, 定名(병산서원 "named 1614").
- 버스 이름: "紅色廣域公車3000路", "急行2路", "豐川2路", "河回接駁巴士"; 대만식 公車 vs 홍콩식 巴士 통일.
- 용궁사 "據寺院傳說": 傳說보다 "寺傳"이 중립적인지(ZH 간체 "据寺院传说"과 함께 결정).
- 殿洞聖堂(대만 천주교는 "天主堂"을 많이 씀).

**일본어 (ja)**
- **船遊縄火遊び（ソニュ・ジュルブルノリ）**: 직역 한자 표기라 가장 위험. 현지 일본어 안내 표기 확인 필요.
- 広域バス3000番(빨간 버스), 急行2番·豊川2番, 屏山書院 시대 "1614年に現名称", 慶基殿 "御真（肖像画）".
- korea.html의 JA 대표 장소 문구(RC3)는 가이드 페이지보다 짧은 옛 문구라 서로 다릅니다(빌드는 번체·태국어만 일치 검사).

**공통**: "Eat nearby (English)" 링크 문구 톤, 계절 중립 문구("…のおすすめは掲載していません") 편집.

### 색인을 켜기 전에 사람이 할 일
- [ ] 위 목록 + i18n-rc 목록 원어민 검수 → `LOCALES_INDEXABLE = true` → 빌드 → 커밋 → Search Console에 sitemap 재제출.
- [ ] 음식 페이지 번역 여부 결정(지금은 영어 전용, 번역하면 `RELS`에 넣고 locale JSON에 요리 문구 추가).
- [ ] 키오스크에 번체를 넣을지(지금은 EN/日本語/中文(간체)/ไทย).

## RC5 (direction/launch-rc5)

`direction/launch-rc4`에서 `direction/perf-cwv` → `direction/growth-kit` → `direction/i18n-rc4` 순서로 병합했습니다. 생성 HTML은 손으로 합치지 않고 모두 새로 빌드했습니다.

**충돌을 어떻게 합쳤나**
- `scripts/build-pages.js`: i18n의 언어별 헬퍼(`head(L, …)`, `footer(L)`, `build()`)를 기준으로 삼고, growth-kit의 OG 카드·press.html·공유 버튼·뉴스레터·이벤트 검사와 perf의 `defer` 스크립트·pacing 검사를 그 위에 다시 얹었습니다. press.html은 `build()` 안에서 영어 페이지로 만들고 sitemap에 넣습니다(77 URL).
- 이벤트 이름은 growth-kit 규칙(snake_case `object_action`)으로 통일했습니다. i18n 쪽의 `region_guide`, `place_guide`, `visitkorea`, `atlas_region`, `copy_korean`, `place_hangul`, `place_postcard`, `place_food`를 새 이름으로 바꿨고, 문서에 없는 이벤트가 있으면 빌드가 실패합니다.
- 모든 언어에 ui 키 2개(`press_long`, `share_guide`)를 추가했습니다. 그래서 다국어 장소 페이지에도 번역된 "이 가이드 공유" 버튼과 푸터의 Press 링크(영어 페이지라고 표시)가 나옵니다. 새 문구 3개 언어 모두 기계 번역이라 검수가 필요합니다.
- `site.js`/`korea.js`: perf의 프레임 루프와 i18n의 `data-copied` 및 언어별 가이드 링크를 함께 남겼고, 이벤트 이름은 growth-kit 것을 따랐습니다. korea.html은 perf의 CLS용 미리 채운 hero, growth-kit의 뉴스레터, i18n의 `data-guide` 링크를 모두 포함합니다.
- PITCH.md: 세 섹션(성능, 성장 키트, RC4 다국어)을 모두 유지했습니다.

**검증 숫자** (헤드리스 Chromium, 포트 8927, 별도 스크립트)
- 빌드: 253페이지(영어 73 + ja/zh-hant/th 각 60), sitemap 77 URL. `build-pages.js`, `check-hangul.js`, `romanize.test.js` 모두 통과했고, 두 번째 빌드에서 바뀐 파일은 0개입니다.
- 전체 크롤링(추적 중인 .html 262개): 콘솔 오류 0, 실패한 요청 0, 4xx/5xx 응답 0, 깨진 내부 링크 0(검사한 링크 14,001개). sitemap URL 77개는 모두 존재합니다. 색인 대상 페이지 77개는 모두 실제로 있는 og:image를 가집니다. 다국어 페이지 180개는 모두 noindex이고 sitemap에 없습니다.
- 눈에 보이는 `*_TODO`: 공개 페이지에는 0개입니다. 내부용 noindex 페이지 `studio.html`에만 5개(LICENCE_PRICE_TODO 등) 있는데, RC4부터 바뀌지 않은 상태입니다.
- 기능: ja 장소 페이지에서 공유를 누르면 `…/ja/places/hwaseong.html?utm_source=share&utm_medium=copy`가 복사됩니다. korea.html 뉴스레터는 "Coming soon"만 보여 주고 POST 요청은 0개입니다. 언어를 ja로 바꾸면 가이드 링크가 `ja/places/`로 바뀌고 이벤트 `lang_switch`가 기록됩니다.
- 성능(`scripts/perf-check.js`, CPU 4배 감속, 390×844 DPR 3, 5회 중앙값). 비교 기준은 `pitch/perf-after.json`이고, 괄호 안은 같은 날 같은 서버에서 perf-cwv 브랜치만 다시 잰 값입니다.

| 페이지 (390) | 지표 | perf-after | RC5 | 차이 |
|---|---|---|---|---|
| korea.html | 평균 프레임 | 30.8ms | 30.8ms | 0% |
| korea.html | 메인 스레드 사용률 | 64% | 63% | -1p |
| korea.html | 처음 5초 긴 작업 | 2716ms | 2789ms | +2.7% |
| korea.html | LCP / CLS | 208ms / 0.0001 | 220ms / 0.0001 | +6% / 0 |
| korea.html | 전송량 | 258KB | 293KB | +13.6% (뉴스레터, share.js, i18n) |
| food/index.html | 처음 5초 긴 작업 | 261ms (오늘 287) | 300ms | +15% (오늘 기준 +5%) |
| food/index.html | TBT | 111ms (오늘 137) | 146ms | +35ms, +32% (오늘 기준 +7%) |
| food/index.html | 프레임 / LCP | 16.6ms / 216ms | 16.6ms / 228ms | 0 / +6% |

`perf-check` 예산(+20%, 최소 여유 포함)은 4개 항목(2페이지 × 2기기) 모두 통과했습니다. food/index의 TBT만 상대값으로 20%를 넘는데, 같은 날 perf-cwv 자체도 137ms가 나와 대부분 서버 측정 편차로 봅니다. 뉴스레터 스크립트를 `defer`로 바꿔 다시 재도 차이가 없어서(155ms) 그대로 두었습니다.

| korea.html 390 | korea.html 1440 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc5-1-korea-390.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc5-2-korea-1440.png) |
| press.html 1440 | /ja/regions/suwon.html 390 |
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc5-3-press-1440.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/rc5-4-ja-suwon-390.png) |

### 사람이 확인할 일
- [ ] 새 ui 문구(`press_long`, `share_guide`)의 ja/zh-hant/th 원어민 검수.
- [ ] 공유 후 상태 문구("Link copied.")와 뉴스레터 폼은 모든 언어에서 영어입니다. 번역할지 결정.
- [ ] 이벤트 이름 변경(i18n 쪽 8개)을 분석 도구 설정에 반영. `docs/analytics-events.md`가 기준입니다.
- [ ] 실기기 확인은 아직 하지 않았습니다(성능 단계 내려감, Web Share, 태국어 키오스크 줄바꿈).

## 전환 측정 (direction/conv-measure)

### 가설
- 전환(제휴 CTA 클릭, 장소·계획 공유, 엽서·카드 저장, 택시·주문 카드 복사)을 세션 단위로 재지 못하면 20% 목표에 가까워지는지 알 수 없습니다. 먼저 재는 장치를 만들고, 이후 모든 개선은 이 숫자로 판단합니다.
- 가설(검증 전): 이탈은 "장소를 봤지만 CTA까지 스크롤하지 않음" 단계에서 가장 클 것입니다. `cta_view` 단계가 이를 확인하거나 반박합니다.

### 바꾼 것
- `analytics.js`(의존성 0, 네트워크 0): 모든 페이지 `<head>`의 첫 스크립트. 탭 단위 `sid`(sessionStorage), `page_view`, CTA 노출 `cta_view`, 세션의 첫 전환에 한 번만 `session_convert {type}`. 모든 dataLayer 이벤트에 `sid`·`ab`가 붙습니다.
- 로컬 A/B: localStorage 배정, `?ab=실험:변형` 강제, `<html data-ab-실험>`으로 CSS 변형. 지금 진행 중인 실험은 없습니다.
- `?debug=funnel` 개발용 패널: landed → viewed place → reached CTA → converted를 이 탭 기준으로 보여 줍니다. 키보드로 닫을 수 있고(44px 버튼) 애니메이션은 없습니다.
- 빠져 있던 측정 보강: 한글 카드 PNG 저장(`hangul_card_download`) 이벤트 추가. 보도 문단 복사는 `press_text_copy`로 분리해 택시 카드 복사(`text_copy`)와 섞이지 않게 했습니다.
- 모든 전환 CTA(`data-affiliate`, `data-share`, `data-copy`, 엽서·한글 카드 버튼)에 `data-track`을 달았습니다. 빌드는 모든 페이지가 analytics.js를 head 첫 스크립트로 불러오는지, 모든 전환 CTA의 `data-track`이 전환 이벤트인지, A/B 파서·배정 로직을 검사합니다.
- `docs/conversion.md`: 퍼널 정의, 이벤트, GA4/Plausible에서 전환율 계산법, 표본 크기 표.

| 장소 페이지, 퍼널 패널 (390, 진입 직후) | 택시 카드 복사 후 전환 (390) | 데스크톱 (1440) |
|---|---|---|
| ![](screens/cv-funnel-mobile-landed.png) | ![](screens/cv-funnel-mobile.png) | ![](screens/cv-funnel-desktop.png) |

### 측정 방법 (이벤트 이름)
- 전환율 = `session_convert`가 있는 세션 ÷ `page_view`가 있는 세션. GA4에서는 `session_convert`를 주요 이벤트로 지정하고 "세션 주요 이벤트 비율"을 봅니다.
- 퍼널: `page_view` → `page_view`(`/places/`) → `cta_view` → `session_convert`. 전환 유형별로 `session_convert.type`(`affiliate`/`share`/`download`/`copy`), 원래 이벤트는 `source`.
- A/B: `experiment_view {exp, variant}`와 모든 이벤트의 `ab` 값으로 나눕니다.

### 예상 효과 (가정)
- 이 작업 자체는 전환율을 바꾸지 않습니다. 효과는 "잴 수 있게 됨"입니다.
- 가정: 기준 전환율이 15%라면, 20%로 올리는 변경을 80% 검정력(α 0.05)으로 확인하는 데 그룹당 약 906 세션, 합계 약 1,812 세션이 필요합니다. 하루 200 세션이면 약 9~10일, 요일 효과를 고려해 2주로 잡습니다(트래픽 수치도 가정).

### 리스크
- 탭 단위 세션: 새 탭으로 연 가이드는 다른 `sid`라서, 우리 계산은 GA4(30분 무활동 기준)보다 전환율을 낮게 보일 수 있습니다. 연결 후에는 도구의 세션 정의를 기준으로 씁니다.
- `dataLayer.push`를 감쌉니다. 나중에 GTM을 붙일 때 GTM이 push를 다시 감싸도 동작은 하지만, 연결 후 이벤트가 두 번 들어가지 않는지 한 번 확인해야 합니다. GA4 향상된 측정의 page_view와 우리 `page_view`는 중복이므로 하나만 씁니다.
- `cta_view`는 아래쪽 CTA(택시 카드, Plan the trip 카드, 주문 카드)만 슬롯별로 페이지당 1회 기록합니다. 히어로 CTA와 위쪽 공유 버튼은 첫 화면에 늘 보이므로 제외합니다.
- 동의 배너: 지금은 아무것도 보내지 않아 필요 없지만, 분석 도구를 연결하는 순간 지역(EU 등)에 따라 동의 절차가 필요할 수 있습니다.
- 공유는 Web Share 시트를 연 뒤 실제로 보냈는지 브라우저가 알려 주지 않습니다(완료 콜백 기준). 복사 기반 전환(`text_copy`, 링크 복사)은 실제 사용 여부와 다를 수 있습니다.

## 장소 페이지 전환 (direction/conv-place)

전환 정의: 세션 안에서 제휴·예약 CTA 클릭(`data-affiliate`), 장소·계획 저장/공유, 엽서·카드 다운로드, 한국어 택시·주문 카드 복사 중 하나라도 하면 전환. 목표는 세션의 20%입니다. 아직 실제 트래픽이 없으므로 아래 효과는 모두 **가설**이고, 숫자는 측정해야 압니다.

### 가설
검색으로 장소 페이지에 들어온 여행자는 "오늘 열었나, 얼마인가, 어떻게 가나"를 먼저 알고 싶어 하고, 답을 얻은 직후에 다음 행동(예약, 택시 카드)을 할 준비가 됩니다. 그래서 답을 첫 화면에 두고, 다음 행동을 손가락 닿는 곳(모바일 하단)과 관심이 가장 높은 곳(방문 정보 바로 뒤)에 두면 전환이 오를 것입니다(가설).

### 바꾼 것
1. **"Plan your visit" 요약 띠** (제목 아래, 390×844 첫 화면 안): 오늘 상태 · 입장료 · 가장 가까운 역. 각 항목은 전체 방문 정보(`#visit-h`)로 연결됩니다.
   - 오늘 상태는 **검증된(checked) 운영시간·휴무일 데이터에서만** 계산합니다(`hoursRules`, `closedRule` in `scripts/build-pages.js`). 월별 시간, 매주 휴무, "매월 첫째 월요일" 휴무, 마지막 입장 시간을 읽습니다. 출처끼리 어긋나거나(`disagree`), 요일별로 다르거나, "check before you go"가 붙었거나, 연도가 박힌 문장은 읽지 않고 "Check hours"로 둡니다. 판정은 브라우저에서 한국 시간 기준(`visit.js`의 `todayStatus`).
   - 결과: 52곳 중 12곳은 "Open today until 17:00 · last entry 16:00"처럼 오늘 상태를 말하고, 휴무 요일만 검증된 곳(예: 창덕궁 월요일)은 그 요일에만 "Closed today"를 말합니다. 나머지는 "Check hours".
   - 공휴일에 휴무일이 바뀌는 곳은 "Public holidays can change this"를 함께 보여 줍니다(공휴일 달력은 넣지 않았습니다).
   - 입장료는 검증된 "Adults N won" / "Free"만, 역은 검증된 경로 문장에 "to X Station, exit N"이 있고 그 뒤에 버스·택시가 없을 때만 보여 줍니다.
   - 모바일 히어로 모델 높이를 줄였습니다(44vh → 30vh, 장소 페이지만). 띠가 첫 화면에 들어가게 하려는 것이고, 모델의 '와우'가 줄어드는 대가가 있습니다.
2. **모바일 하단 액션 바** (699px 이하): 히어로를 지나면 나타나고 푸터가 보이면 숨습니다. "Tickets & tours"(제휴 자리표시자, `data-slot="dock:tours"`)와 "Show taxi card"(`#taxi`로 이동, 카드에 포커스·윤곽선). 버튼 48px, safe-area 여백, 본문에 하단 패딩을 줘서 내용을 가리지 않고, reduced motion이면 애니메이션 없음. 숨은 상태에서는 `visibility:hidden`이라 탭 순서에 끼지 않습니다.
3. **제휴 카드 위치와 문구**: "Plan the trip" 블록을 방문 정보 바로 뒤로 옮겼습니다(전: 엽서 CTA 뒤). 카드마다 상품 종류에 맞는 사실만 담은 장점 한 줄(✓)을 넣었습니다. 예: 투어 "Price and start time fixed before you go.", KTX "Your seat is reserved before you reach the station." 가격·할인·남은 수량·후기는 넣지 않았습니다. 지역·계절 페이지의 같은 카드에도 같은 줄이 붙습니다.
4. **Nearby 카드의 "N min walk"**: 데이터(`place-content.json`의 `near_times`, 자체 출처가 있고 의심 목록에 없을 때)에 있을 때만 표시합니다. **현재 데이터에는 장소 간 이동 시간이 하나도 없어서 지금은 아무 카드에도 표시되지 않습니다.** 장치와 테스트만 넣었습니다.

| 경복궁 1440 | 경복궁 390 (첫 화면) |
|---|---|
| ![](screens/cv-place-gyeongbokgung-desktop.png) | ![](screens/cv-place-gyeongbokgung-mobile.png) |
| 경복궁 390 (액션 바 + 장점 줄) | 성산일출봉 390 (첫째 월요일 휴무일) |
| ![](screens/cv-place-gyeongbokgung-mobile-bar.png) | ![](screens/cv-place-seongsan-mobile.png) |
| 성산일출봉 390 (액션 바, reduced motion) | |
| ![](screens/cv-place-seongsan-mobile-bar.png) | |

스크린샷의 "오늘"은 Playwright 시계를 고정해 찍었습니다: 경복궁 2026-12-11 11:00 KST, 성산 첫 화면 2026-12-07(첫째 월요일) 11:00 KST.

### 측정 방법 (이벤트 이름, `docs/analytics-events.md`)
- 전환 이벤트(기존): `affiliate_click`(slot으로 위치 구분: `hero:tours`, `place:<key>:<kind>`, `dock:tours`), `text_copy`(택시 카드 복사), `page_share`, `postcard_cta_click` → `postcard_download`.
- 새 이벤트:
  - `visit_status_view` (status = `today_open` / `today_later` / `today_done` / `today_24h` / `today_closed` / `today_closed_nth` / `check_hours`): 오늘 상태를 말할 수 있는 페이지와 못 하는 페이지의 전환율 비교용.
  - `visit_summary_click`: 요약 띠 → 방문 정보.
  - `action_bar_view`: 액션 바가 실제로 보인 페이지뷰(모바일에서 히어로를 지나 스크롤한 세션). `dock:tours` 클릭률의 분모.
  - `taxi_card_open`: 액션 바의 "Show taxi card". 이어지는 `text_copy`와 묶어 보면 택시 카드 경로의 전환을 볼 수 있습니다.
- 읽는 법: 장소 페이지 세션 중 전환 이벤트가 1개 이상인 비율(목표 20%). 위치 효과는 `affiliate_click`의 slot 비율로, 액션 바 효과는 `action_bar_view` 대비 `dock:tours` + `taxi_card_open`으로 봅니다. 이전 버전과의 비교 데이터는 없으므로 A/B가 필요하면 분석 도구를 연결한 뒤 이 브랜치 전/후를 나눠 배포해야 합니다.

### 예상 효과 (가정)
- 모바일 장소 페이지 세션의 제휴 클릭률이 오를 것으로 봅니다. 하단 바는 스크롤 위치와 상관없이 항상 한 번의 탭 거리라서입니다(가정, 크기 미정).
- 방문 정보 직후의 카드는 엽서 CTA 뒤였을 때보다 더 많이 보일 것입니다(스크롤 깊이 감소, 가정).
- 오늘 상태를 말해 주는 12곳은 "Check hours" 페이지보다 이탈이 적고 전환이 높을 것입니다(가정, `visit_status_view`로 검증).
- 20% 목표에 이번 변경이 얼마나 기여하는지는 데이터가 없어 말할 수 없습니다.

### 리스크
- **틀린 "오늘" 상태**: 공휴일 대체 휴무, 임시 휴관, 계절 경계는 데이터에 없습니다. 공휴일 문구로 완화했지만, 예를 들어 화요일이 공휴일인 날 경복궁은 "Closed today"로 잘못 나옵니다. 운영시간 데이터가 바뀌면 파서가 "Check hours"로 물러나도록 보수적으로 만들었습니다(빌드 assert 포함).
- 빌드 날짜가 아닌 방문자 시계를 씁니다. 기기 시계가 틀리면 상태도 틀립니다.
- 제휴 링크는 여전히 자리표시자(`PARTNER_ID_TODO`)라 클릭해도 아무 데도 가지 않습니다. 실제 클릭률은 링크가 생긴 뒤에야 의미가 있습니다.
- 모바일 히어로 모델이 작아졌습니다. '와우'가 공유·엽서 전환에 기여했다면 그쪽이 떨어질 수 있습니다.
- 하단 바가 본문 위에 떠 있어 일부 사용자에게 방해가 될 수 있습니다(푸터 근처에서는 숨김).
- 새 ui 문구 25개(ja / zh-hant / th)는 제가 번역했습니다. 원어민 검수가 필요합니다.
- "N min walk"는 데이터가 없어 화면에 아무것도 바뀌지 않았습니다. 장소 간 이동 시간을 출처와 함께 조사해야 합니다.

### 사람이 확인할 일
- [ ] 새 ui 문구(`glance_*`, `today_*`, `bar_*`, `book_*_why`)의 ja/zh-hant/th 원어민 검수.
- [ ] 장점 줄 6개가 실제 제휴 상품 조건과 맞는지, 계약 후 확인.
- [ ] `near_times`(장소 간 도보·차량 시간)를 출처와 함께 채울지 결정.
- [ ] 실기기(노치·홈 인디케이터)에서 하단 바 safe-area 확인.


---

## 전환 실험: 홈 → 장소 퍼널 (direction/conv-funnel)

전환 정의(이번 작업 기준): 한 세션에서 제휴/예약 CTA 클릭(`affiliate_click`), 장소·계획 저장/공유(`page_share`, `postcard_share`, `hangul_card_share`, `postcard_link_copy`, `hangul_link_copy`), 엽서·카드 저장(`postcard_download`), 한국어 택시·주문 카드 복사(`text_copy`) 중 하나 이상. 목표는 세션의 20%. **아직 실제 트래픽이 없어 아래 효과는 모두 가설이며 측정된 수치가 아닙니다.**

### 가설
방문자는 홈에서 자기 여행에 맞는 곳을 찾으려면 지역 카드 → 지역 페이지 → 목록을 직접 훑어야 해서 이탈한다. 홈에서 "어디를, 언제"만 고르면 바로 3–4곳을 보여 주고, 돌아온 방문자에게 보던 곳을 다시 보여 주면 장소 페이지 도달이 늘고, 전환 버튼(택시 카드 복사, 공유, 제휴 카드)은 장소 페이지에 있으므로 전환도 늘 것이다.

### 바꾼 것
1. **여행 찾기(홈 히어로 바로 아래)**: "I'm visiting [지역 ▾] in [월 ▾]" → 즉시 3–4곳 추천 + "See the full <지역> guide". 추천 순서는 `data/seasons.js`의 `tripPicks()` 하나로 정합니다: 그 달 계절 추천(pick 순서) → 여러 계절에 추천된 곳 → 유네스코 → 데이터 순서. 카드에 이유 태그("In season" / "UNESCO")를 붙였고, 없는 이유는 만들지 않았습니다. 빌드가 서울 + 빌드 월 결과를 HTML에 찍어 두어(크롤 가능, 레이아웃 이동 없음) korea.js는 이번 달로 다시 계산합니다. JS가 없으면 일반 GET 폼이 장소 허브(`places/`)로 가고, `<noscript>`에 7개 지역 가이드(`regions/<key>.html`) 링크가 있습니다. 정적 GET 폼은 지역별 URL을 고를 수 없어서 이렇게 했습니다.
2. **최근 본 곳**: 장소 페이지(모든 언어)가 이 기기의 localStorage(`recentPlaces`, 최대 8개, 키와 화면 이름만)에 스스로를 기록하고, 홈과 지역 페이지가 최대 6개를 칩으로 보여 줍니다. "이 기기에만 저장됩니다" 문구와 지우기 버튼이 있고, 어디로도 전송하지 않습니다.
3. **모든 홈 카드에 행동 라벨**: 지역·계절·장소·먹거리 카드 끝에 "Open guide →", 3D 지도 카드에 "Open the 3D map →". 빌드가 모든 `.card`에 라벨이 있는지 assert합니다.
4. **지역 페이지 "Start here" 3곳**: 히어로 바로 아래, 전체 목록 위. 같은 `tripPicks()`를 월 없이 씁니다(예: 서울 = 경복궁·창덕궁·반가사유상, 제주 = 한라산·성산일출봉·만장굴). 영어 + ja/zh-hant/th 지역 페이지 28개 모두.
5. 새 문구는 홈 6개 언어(`data/i18n.js`)와 지역 페이지 4개 언어(`data/locales/*.json`)에 넣었습니다. 영어 외에는 기계 번역 보조이며 원어민 검수가 필요합니다(파일 주석에 표시).

| 여행 찾기 1440 (제주 · 7월) | 여행 찾기 390 |
|---|---|
| ![](screens/cv-1-finder-desktop.png) | ![](screens/cv-1-finder-mobile.png) |
| 최근 본 곳 (홈 1440) | 지역 페이지: 최근 본 곳 + Start here (390) |
| ![](screens/cv-2-recent-desktop.png) | ![](screens/cv-3-region-mobile.png) |

### 측정 방법 (이벤트 이름)
모두 `window.dataLayer`에만 쌓이고, 분석 도구는 아직 연결 전입니다. 기준 문서는 `docs/analytics-events.md`("Conversion and the home → place funnel" 절)입니다.

| 이벤트 | 언제 | 값 |
|---|---|---|
| `trip_finder_switch` | 여행 찾기에서 지역·월을 바꿈 | region, month, lang |
| `trip_pick_click` | 추천 카드 클릭 | key, rank(1–4), lang |
| `trip_guide_click` | "See the full … guide" 클릭 | key(지역), lang |
| `recent_place_click` | 최근 본 곳 칩 클릭(홈·지역 페이지) | key, lang 또는 page |
| `start_here_click` | 지역 페이지 Start here 카드 클릭 | key, page |

비교할 지표: (a) 홈 세션 중 위 이벤트 하나 이상을 보낸 비율, (b) 그런 세션과 아닌 세션의 전환율(위 정의), (c) `trip_pick_click.rank`별 클릭 분포(순위 로직 검증), (d) 지역 페이지에서 `start_here_click` 대 전체 목록 클릭. 장소 페이지 조회는 분석 도구의 페이지뷰로 셉니다(별도 이벤트 없음).

### 예상 효과 (가정, 측정 전)
- 홈에서 장소 페이지로 가는 세션이 늘 것으로 봅니다. 숫자 목표는 트래픽이 생긴 뒤 기준선을 잰 다음에 정합니다. 지금 수치를 쓰면 지어낸 값이 됩니다.
- 전환 이벤트 대부분(택시 카드 복사, 제휴 카드, 엽서 CTA)이 장소 페이지에 있으므로, 장소 페이지 도달이 늘면 20% 목표에 가까워질 것이라는 것이 이 브랜치의 핵심 가정입니다.
- 최근 본 곳은 재방문자에게만 보이므로 첫 방문 전환에는 영향이 없습니다.

### 리스크
- 추천 순서는 편집 데이터(계절 pick, 유네스코 여부)로 정한 규칙일 뿐 개인화가 아닙니다. 전주처럼 계절 pick이 없는 지역은 늘 같은 4곳이 나옵니다.
- 히어로 아래에 섹션이 하나 늘어 지역 카드가 한 화면 아래로 내려갔습니다. 지역 카드 클릭(`region_guide_click`)이 줄 수 있으니 함께 봐야 합니다.
- 최근 본 곳 칩에는 그 장소를 본 페이지의 언어로 된 이름이 저장됩니다. 지역 페이지에서는 다른 언어 이름이 보일 수 있습니다(홈은 현재 언어로 다시 씁니다). 칩 행이 나타나면서 아래 내용이 밀리는 것은 재방문 때만 생깁니다.
- 홈 정적 HTML의 추천 4곳은 빌드한 달 기준이라, 빌드할 때마다 달이 바뀌면 korea.html이 달라집니다(계절 배너와 같은 방식).
- JS 없이 폼을 제출하면 지역 페이지가 아니라 장소 허브로 갑니다(지역 직행 링크는 noscript 안에 있음).
- 새 번역 문구는 원어민 검수 전입니다.
- 확인: 390×844, 1440×900 Chromium에서 콘솔 오류 0. 이벤트 5종 payload 확인, Tab으로 지역·월 선택 상자 도달, 새 터치 대상 최소 높이 44px. 실기기 확인은 하지 않았습니다.

## 전환 실험: 저장 & 공유 루프 (`direction/conv-save`)

전환 정의(이번 작업 공통): 세션 안에서 제휴/예약 CTA 클릭(`affiliate_click`), 장소·계획 저장 또는 공유, 엽서·카드 다운로드, 한국어 택시/주문 카드 복사 중 하나라도 하면 전환. 목표 20%. 실제 트래픽이 아직 없으므로 아래 효과는 모두 **가설**이고, 측정할 수 있게 이벤트만 심었습니다.

### 가설
여행자는 출발 며칠~몇 주 전에 노트북으로 조사하고, 여행 중에는 휴대폰을 씁니다. 계정 없이 ♡ 한 번으로 쌓이는 "My Korea list"가 있으면 둘러보기가 "저장된 계획"(전환)이 되고, QR로 휴대폰에 옮긴 리스트가 여행 당일 다시 사이트로 데려옵니다(재방문). 리스트 페이지에 그 지역의 예약 카드와 먹거리 가이드를 붙이면 계획 단계의 방문자가 제휴 CTA를 만나는 지점이 하나 더 생깁니다.

### 바꾼 것
1. **♡ Save 버튼**: 모든 장소 페이지 히어로(4개 언어)와 모든 장소 카드(지역·허브·장소 하단·계절 페이지, korea.html "Places to start with")에 토글 버튼. `aria-pressed`, 44px, 키보드 조작, 저장 시 "Saved to My list, in this browser only." 상태 문구. 저장소는 `localStorage`의 `mylist` 키뿐입니다. JS나 저장소가 막혀 있으면 버튼이 아예 나타나지 않습니다(죽은 버튼 없음).
2. **헤더 배지**: 모든 가이드 페이지와 korea.html 상단에 "♡ My list (n)" 링크.
3. **mylist.html** (noindex, 사이트맵 제외): 저장한 장소를 지역별로 묶어 영업시간·휴무·요금(검증 안 된 값은 "to verify" 표시), 택시용 한국어 이름과 복사 버튼, ↑/↓ 순서 변경, 삭제. 지역마다 해당 지역 제휴 카드(자리표시자, `data-slot="mylist:<region>:<kind>"`)와 먹거리 가이드 링크(서울·경주·부산·제주).
4. **"Send to my phone"**: `vendor/qrcode.js`로 `mylist.html#list=key,key` 링크의 QR을 `<dialog>`에 표시(Esc로 닫힘), 링크 복사, 지원 기기에서는 Web Share. 링크 자체에 리스트가 들어 있어 서버로 아무것도 보내지 않습니다.
5. **공유 링크로 들어오면**: 알 수 있는 장소 키만 골라(나머지는 버림) "Someone shared 3 places with you → Add these 3 places to my list / No thanks"를 묻습니다. 묻지 않고 추가하지 않습니다.

![](screens/cv-save-place.png)
![](screens/cv-mylist-desktop.png)
![](screens/cv-mylist-mobile.png)
![](screens/cv-qr-dialog.png)
![](screens/cv-import.png)

### 측정 방법 (이벤트 이름, `docs/analytics-events.md`)
| 이벤트 | 언제 | 값 |
|---|---|---|
| `place_save` | ♡ 저장 (히어로·카드) | key, n(저장 후 개수), page |
| `place_unsave` | ♡ 해제 또는 리스트에서 Remove | key, n, page |
| `list_view` | mylist.html 열람 | n, shared(공유 링크의 장소 수) |
| `list_share` | QR 열기 / 링크 복사 / 웹 공유 완료 | channel(`qr`/`copy`/`native`), n |
| `list_import` | 공유 링크의 장소 추가 수락 | n |

- 전환율 = (`place_save`, `list_share`, `list_import`, `affiliate_click`, `text_copy`, `page_share`, `postcard_download`, `postcard_share` 중 하나라도 보낸 세션) / 전체 세션.
- 루프 지표: 저장 세션 중 `list_share` 비율, `utm_medium=qr` 유입 세션 수(휴대폰으로 옮긴 리스트의 재방문), `list_view` 이후 `affiliate_click`(slot이 `mylist:`로 시작) 비율.
- 이벤트에 리스트 내용이나 개인정보는 담지 않습니다.

### 예상 효과 (가정, 검증 전)
- 장소 페이지 방문 세션의 일부가 ♡를 누르면 그 자체가 전환이므로, 저장 버튼이 전환율 20% 목표에 가장 크게 기여할 것으로 봅니다. 구체적인 수치는 트래픽이 생긴 뒤 위 이벤트로 확인해야 합니다.
- QR로 옮긴 리스트는 여행 중 재방문을 만들고, 그때 택시 카드 복사(`text_copy`)가 다시 일어날 것으로 예상합니다.

### 리스크
- `localStorage`는 기기·브라우저마다 따로라서 브라우저 데이터를 지우면 리스트가 사라집니다(페이지에 명시). 계정·동기화는 일부러 넣지 않았습니다.
- 저장은 쉬운 전환이라 "의도가 약한 클릭"이 전환율을 부풀릴 수 있습니다. `place_save`만으로 된 전환과 `list_share`·`affiliate_click` 전환을 따로 봐야 합니다.
- 공유 링크는 리스트를 URL에 그대로 담습니다(장소 키만, 개인정보 없음). 장소 수가 많으면 QR이 촘촘해집니다(52곳 전부도 버전 상한 안이지만 작은 화면에서 인식률 확인 필요).
- korea.html 카드의 저장 버튼 aria-label은 언어를 바꿔도 영어로 남습니다(`shortcut:` 주석). mylist.html은 영어 전용입니다.
- 공유 링크 QR은 `SITE_URL`(canonical) 기준이라 실제 도메인 확정 전에는 예시 도메인을 가리킵니다.

## 전환 통합 (direction/conv-all)

conv-measure → conv-place → conv-funnel → conv-save를 이 순서로 합치고, 의도가 높은 순간에 쓰는 장치 네 개를 더했습니다.
전환 = 세션 안에서 제휴·예약 CTA 클릭, 장소·리스트 저장 또는 공유, 카드 다운로드, 한국어 택시·주문 카드 복사.

### 가설
- 택시 카드와 주문 카드가 가장 필요한 순간은 **데이터가 없을 때**(공항 도착 직후, 지하 상가, 로밍 없음)입니다.
  "Save card for offline"으로 카드를 PNG로 휴대폰에 남기면 실제로 쓸 수 있고, 그 자체가 강한 전환(download)입니다.
- 모바일 하단 바의 두 번째 버튼을 "택시 카드 보기"(전환 아님)에서 **♡ Save**(전환)로 바꾸면 스크롤 중 언제든 한 번에 저장할 수 있습니다.
  택시 카드는 첫 화면 요약 띠의 "Taxi · Show taxi card →"로 한 번에 갈 수 있게 남겼습니다.
- 저장 직후 "Saved to your list · View list" 알림이 리스트 → 폰으로 보내기(share) 루프를 보여 줍니다.

### 바꾼 것
- 택시 카드(장소 페이지)와 주문 카드(음식 페이지)에 **Save card for offline**: 기기 안에서 캔버스로 한국어 큰 글씨 + 영어 한 줄 + 장소 이름을 그려 PNG로 저장. 이벤트 `card_download`(type `download`). 아무것도 서버로 보내지 않습니다.
- 장소 페이지 모바일 하단 바: [예약 CTA] [♡ Save ↔ ♥ Saved]. 요약 띠에 "Taxi" 항목(`taxi_card_open`). 데스크톱: 방문 정보 옆 **Save & send to phone** 상자(♡ Save + mylist.html 링크, `mylist_link_click`).
- 세션 첫 저장 때 작은 토스트(role=status, aria-live polite, 6초 뒤 사라짐, 화면을 막지 않음, reduced motion이면 페이드 없음).
- 홈 트립 파인더 결과와 지역 페이지 "Start here" 카드에도 ♡.
- `analytics.js`: `place_save`·`list_import` → save, `list_share` → share, `card_download` → download. 한 클릭 = dataLayer 푸시 한 번(측정·퍼널 브랜치가 같은 클릭 핸들러를 고쳐서 하나로 합침).
- `?debug=funnel` 패널과 `docs/conversion.md` §7: **타입별 전환**(affiliate / save / share / download / copy)을 따로 보고, 20% 목표는 save를 뺀 전환율로 판정.
- `scripts/journeys.js`: 15개 방문 경로 × 390/1440, 경로마다 `session_convert` 정확히 1번(또는 0번)·타입·콘솔 오류·외부 요청을 검사. 현재 30/30 통과.

| 택시 카드 + 오프라인 저장 (390) | 저장된 PNG | 하단 바 ♥ Saved + 토스트 (390) |
|---|---|---|
| ![](screens/cva-taxi-card-390.png) | ![](screens/cva-offline-card.png) | ![](screens/cva-dock-saved-390.png) |

| Save & send to phone (1440) | 파인더 카드 ♡ (390) | 디버그 패널 타입별 (390) |
|---|---|---|
| ![](screens/cva-sendbox-1440.png) | ![](screens/cva-finder-save-390.png) | ![](screens/cva-debug-types-390.png) |

### 2차 (검증 지적 수정 + 레버 4개)
퍼널 모델(가정치, 트래픽 없음): 기본 시나리오 세션 전환율 약 13%(save 제외 7.8%), 목표 20%. 가장 큰 레버는 트래픽의 약 75%인
검색 유입 → 장소 페이지에서 한국어 택시 카드를 복사·저장하는 것, 그다음 저장 → 폰으로 보내기(share), 그다음 공유 링크로 들어온 방문자입니다.

수정(검증 지적):
- "Save & send to phone" 상자: QR 버튼은 `SITE_LIVE` 전에는 숨겨져 있으므로, 그 전에는 "링크를 복사해 폰에서 열기"만 말합니다(en/ja/zh-hant/th, 빌드 assert).
- 390x844에서 키보드 포커스가 하단 바 밑에 숨지 않도록 `scroll-padding-bottom`(빌드 assert). 경복궁·성산일출봉을 Tab으로 끝까지 돌며 확인: 포커스 95개·88개 중 가려진 것 0개.
- 토스트: 마우스를 올리거나 포커스가 있으면 자동 숨김 타이머를 멈춤(WCAG 2.2.1). 포커스가 안에 있을 때 닫히면 헤더의 My list 링크로 포커스를 옮김.
- 오프라인 택시 PNG에 페이지와 같은 한국어 요청 문장("…으로 가 주세요")을 이름 아래에 넣음.

레버:
- **첫 화면 요약 띠의 Taxi 줄**에 버튼 두 개: "Copy Korean"(`text_copy`), "Save for offline"(`card_download`), 둘 다 slot `strip:taxi`. Taxi 줄을 두 번째로 올려 390x844 첫 화면 안에 들어옵니다. 아래의 전체 택시 카드는 그대로입니다. `strip:*`는 `cta_view` 대상이 아닙니다(첫 화면이므로).
- **저장 → 보내기**: 첫 저장 토스트가 "Send list to your phone"(`toast_send_click`) → `mylist.html#send`가 보내기 버튼에 포커스. 내 리스트의 "Send this list to your phone" 영역은 "Copy link"(터치 기기에서 Web Share가 있으면 "Share to my phone…")가 주 버튼이고, 리스트는 링크 안에만 들어 있으며 열면 추가 전에 묻는다고 설명합니다(`list_share`).
- **공유 링크 착지**(`utm_source=share`): 리스트·엽서·한글 링크로 들어오면 짧은 환영 한 줄(무엇인지 + 버튼 하나: 리스트 추가 / 내 엽서 만들기 / 레슨 1 시작). ✕로 닫을 수 있고 탭당 한 번. `share_landing_view`·`share_landing_click`·`share_landing_dismiss`.
- **진짜 저장만**: 같은 세션에서 저장했다 모두 취소하면 save 전환이 아님(`session_unconvert`, 이벤트 기록은 유지). conversion.md §1.
- `scripts/journeys.js` 22개 경로 × 390/1440 = **44/44 통과**(띠 복사, 띠 오프라인 저장, 저장 → 토스트 → 보내기 → `list_share`, 공유 리스트 → 환영 → 추가, 공유 엽서·한글 → 환영 → CTA, 저장 + 취소 = 순 전환 없음).

| 요약 띠 Taxi 버튼 (390, 첫 화면) | 요약 띠 (1440) | 띠에서 저장한 PNG |
|---|---|---|
| ![](screens/cvb-strip-390.png) | ![](screens/cvb-strip-1440.png) | ![](screens/cvb-strip-offline-card.png) |

| 토스트 "Send list to your phone" (390) | 토스트 (1440) | mylist.html#send (390) |
|---|---|---|
| ![](screens/cvb-toast-send-390.png) | ![](screens/cvb-toast-send-1440.png) | ![](screens/cvb-send-390.png) |

| 공유 리스트 환영 (390) | 공유 엽서 환영 (390) | 공유 엽서 환영 (1440) | 공유 한글 환영 (390) |
|---|---|---|---|
| ![](screens/cvb-welcome-list-390.png) | ![](screens/cvb-welcome-postcard-390.png) | ![](screens/cvb-welcome-postcard-1440.png) | ![](screens/cvb-welcome-hangul-390.png) |

### 측정 방법 (이벤트 이름)
- 전체 전환율 = `session_convert`가 있는 세션 ÷ `page_view` 세션(세션당 1번, 첫 타입).
- 타입별: affiliate=`affiliate_click`, save=`place_save`·`list_import`, share=`page_share`·`list_share`·엽서/한글 공유, download=`card_download`·`postcard_download`·`hangul_card_download`, copy=`text_copy` — 각 이벤트가 있는 세션 ÷ 전체 세션.
- 새 장치별: `card_download`(slot `card:taxi-<장소>` / `card:order-<음식>`), 하단 바 저장은 `place_save` + `action_bar_view`, `mylist_link_click`, `toast_send_click`, 띠 버튼은 slot `strip:taxi`, 공유 착지는 `share_landing_view` → `share_landing_click`.
- 진짜 저장: `session_convert` 뒤에 `session_unconvert`가 없는 세션만 셉니다.

### 예상 효과 (가정, 트래픽 없음)
- 실제 측정값은 없습니다. 가정: 장소 페이지 세션의 일부가 택시 카드를 저장/복사하고, 하단 바 ♡가 저장을 늘립니다.
- 퍼널 모델 기본 시나리오 13%(save 제외 7.8%)는 2차 레버 전 추정입니다. 띠 버튼·보내기 루프·공유 착지가 각각 얼마나 올리는지는 측정 전이며, 20% 도달은 보장하지 않습니다.
  save는 약한 전환이므로 판정은 save 제외 전환율로 합니다(전체율은 참고).

### 리스크
- PNG 한글은 기기 폰트로 그립니다(Noto Sans KR → Apple SD Gothic Neo → Malgun Gothic). 한글 폰트가 없는 기기에서는 네모로 나올 수 있습니다(대부분 휴대폰에는 있음). 실기기 확인 전.
- 토스트 문구와 홈 카드의 ♡ aria-label, 음식 페이지 버튼은 영어만(코드에 `shortcut:` 표시). 장소 페이지 문구(Save card for offline, Saved, Save & send to phone)는 ja/zh-hant/th 번역을 넣었지만 원어민 검수 전.
- 하단 바에서 "택시 카드 보기"가 빠졌습니다. 요약 띠에서 한 번에 갈 수 있지만, 하단 바 클릭 수는 conv-place 기준과 직접 비교할 수 없습니다.
- 요약 띠가 모바일 첫 화면에서 한 줄(약 50px) 길어졌습니다. 띠 버튼 클릭이 아래 택시 카드 클릭을 대체만 하는지(잠식) 새로 늘리는지는 slot별로 봐야 합니다.
- 토스트·내 리스트 보내기·공유 환영 문구는 영어만(`shortcut:`). 이미 휴대폰에서 보는 사람에게 "Send list to your phone"은 어색할 수 있습니다(터치 기기에서는 Share가 주 버튼).
- 한 세션에 여러 타입이 있어도 `session_convert`는 첫 타입 하나만 갖습니다. 타입별 비율은 원래 이벤트로 계산해야 합니다(conversion.md §7).

### 사람이 확인할 일
- [ ] 실제 휴대폰(iOS Safari, Android Chrome)에서 PNG 저장 위치와 한글 렌더링 확인
- [ ] ja/zh-hant/th 새 문구 원어민 검수
- [ ] 분석 도구 연결 시 타입별 주요 이벤트 설정(conversion.md §7)
