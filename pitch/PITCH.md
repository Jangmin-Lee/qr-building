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
- [ ] **독자 원문 카피**: 3라운드에서 장소당 영문 가이드 261–349단어와 출처를 넣었습니다(launch-content 브랜치). 사람의 편집 검수가 남았습니다. 정문의 JA/ZH 번역과 이번에 추가한 UI 문구(가이드·엽서 버튼) 원어민 검수.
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
