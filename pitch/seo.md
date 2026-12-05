# 기획서: "Korea in ASCII" → 검색으로 들어오는 한국 문화유산 여행 가이드

브랜치: `direction/seo-heritage-pages` · 방향: **오가닉 검색 엔진(SEO 정적 페이지)**

---

## 1. 한 줄 컨셉 / 타깃 페르소나

**한 줄 컨셉**: "구글에서 *Gyeongbokgung tickets hours*를 검색한 외국인이 도착하는 페이지가, 회전하는 3D ASCII 경복궁으로 시작하는 가장 쓸모 있는 방문 가이드."

지금의 heritage.html은 한 장짜리 체험형 페이지라서 검색엔진이 볼 수 있는 텍스트가 거의 없습니다. 이 브랜치는 유산 40곳 + 지역 4곳을 **각각 크롤링 가능한 정적 페이지**로 만들고, 모든 페이지 맨 위에 이 제품의 시그니처인 실시간 3D ASCII 모델을 둡니다.

| 페르소나 | 국가 (가정) | 검색·스크롤 행동 |
|---|---|---|
| **A. 첫 한국 여행 계획자** (25–40세) | 미국, 영국, 호주, 싱가포르, 필리핀 | 출발 2–6주 전 구글 검색: "things to do in Gyeongju", "Gyeongbokgung Palace hours", "how to get to Gamcheon Culture Village" |
| **B. 여행 중 모바일 사용자** | 위와 같음 + 동남아 | 현장에서 폰으로 검색: "Seokguram how to get there", 택시기사에게 보여줄 한국어 이름, 네이버/카카오맵 링크 필요 |
| **C. K-컬처 팬 / 디자인 감성층** | 전 세계 (Reddit, X, Pinterest) | "Korean moon jar", "pensive bodhisattva" 같은 이미지·오브젝트 검색, ASCII 아트를 공유 |

핵심은 A·B의 **"정보성 + 거래 직전" 검색 의도**입니다. 티켓·투어·숙소·한복 예약이 바로 따라오는 키워드라서 제휴(affiliate) 수익과 바로 연결됩니다.

---

## 2. 왜 트래픽이 몰리는가 (유입 채널과 구체 메커니즘)

### 2-1. 롱테일 SEO (주 채널)
- **페이지 = 검색 의도 1개**. 장소마다 유형에 맞춘 제목 템플릿 (빌드 스크립트가 길이 70자 이하를 assert로 검사):
  - 유적: `Gyeongbokgung Palace, Seoul: Hours, Tickets & How to Get There`
  - 자연: `Seongsan Ilchulbong, Jeju: Visitor Guide & How to Get There`
  - 박물관 소장품: `White Porcelain Moon Jar: Where to See It in Seoul`
  - 지역: `Things to Do in Gyeongju: 10 Heritage Sights & Visitor Guide`
- 검색량이 큰 이름으로 바꿔 씀: "Dabotap Pagoda" → **Bulguksa Temple**, "Iljumun Gate" → **Beomeosa Temple**.
- **구조화 데이터**: TouristAttraction / VisualArtwork(소장품) / TouristDestination + ItemList(지역) / BreadcrumbList JSON-LD → 리치 결과(빵부스러기, 명소 카드) 노출 가능성.
- **내부 링크 그물**: 장소 → 같은 지역 9곳 → 지역 페이지 → 다른 지역 → 허브(`/places/`). 3D 체험 페이지(heritage.html)에서도 각 패널에 "Visitor guide →" 링크를 추가해 기존 트래픽이 SEO 페이지로 흐르게 함.
- sitemap.xml(46 URL), robots.txt, canonical, hreflang 뼈대(en + x-default, 번역 추가 시 `LOCALES` 한 줄).

### 2-2. 다국어 확장 = 페이지 수 × 언어 수
- 같은 빌드 스크립트로 `/ja/`, `/zh-Hant/`, `/th/` 페이지를 찍어내면 페이지 수가 언어마다 늘어남. 일본·대만·태국은 한국 방문객 상위 국가이면서 영어권보다 경쟁이 약한 검색 시장(가정).

### 2-3. 소셜 공유 / 바이럴 루프
- **장소마다 1200×630 OG 카드**(`og/*.jpg`, 44장)를 자동 생성: 3D ASCII 모델 + 영문/한글 이름 + 단청 컬러 바. 링크를 공유하면 카드가 "이게 뭐지?" 하고 눌러보게 만드는 시각적 훅.
- **"Show this to your driver" 카드**: 크게 쓴 한국어 이름 + "경복궁으로 가 주세요" + 복사 버튼 + 네이버/카카오/구글 지도 링크. 여행자가 실제로 저장·공유하는 유틸리티라서 재방문과 북마크를 만듦.
- Reddit r/koreatravel, r/ASCII, Hacker News "Show HN"(소프트웨어 래스터라이저 자체가 화제성), Pinterest(ASCII 카드 이미지).

### 2-4. 파트너십
- 한국관광공사/VisitKorea 링크를 이미 모든 페이지에 두고 있음 → 지자체·관광공사 콘텐츠 협업, 호스텔·게스트하우스 QR 포스터(기존 index.html의 QR 자산 재사용).

---

## 3. 수익 모델

> 아래 숫자는 모두 **가정(assumption)** 이며 실측이 아닙니다.

| 수익원 | 파트너 유형 | 페이지 내 위치 (이번 브랜치에 placeholder로 구현) |
|---|---|---|
| **투어·입장권 제휴** | Klook, KKday, GetYourGuide, Viator | 히어로 CTA "Tickets & tours →", "Plan the trip" 카드 |
| **숙소 제휴** | Agoda, Booking.com, Trip.com | "Hotels near {장소}" 카드 |
| **지역별 상품** | 한복 대여(서울), KTX 승차권(경주·부산), 렌터카(제주), eSIM | 지역별 3번째 카드 (`BOOK_BY_REGION`) |
| **디스플레이 광고** | AdSense → 트래픽 증가 시 Mediavine/Raptive류 | 본문 중간 `data-ad-slot` 1개, 허브 하단 1개 |
| **스폰서/협찬** (후기) | 지자체, 박물관, 항공사 | 지역 페이지 상단 "presented by" 슬롯 (미구현) |

모든 링크는 `href="#" data-affiliate="klook" data-partner-id="PARTNER_ID_TODO" rel="sponsored nofollow"`로 되어 있고, 클릭하면 `window.dataLayer`에 `affiliate_click`(partner, slot)만 기록합니다. 실제 ID, 가격, 후기, 사용자 수는 일절 넣지 않았습니다.

**단위 경제 (가정)**: 월 방문 10만 × 제휴 링크 클릭률 5% × 예약 전환 3% × 건당 수수료 5,000원 ≈ 월 75만 원 + 광고 RPM 10,000원 × 10만 PV ≈ 월 100만 원. 페이지 수(언어 × 장소)와 함께 선형 이상으로 늘어나는 구조.

---

## 4. 비주얼 컨셉

- **"검색 결과 중 유일하게 살아 움직이는 페이지"**: 경쟁 여행 블로그는 스톡 사진 + 광고 범벅. 이 페이지는 near-black 배경 위에 실시간 회전하는 3D ASCII 건축물이 첫 화면을 차지합니다. 사진이 아니라서 저작권 문제가 없고, 용량도 heritage3d.js 하나(약 89KB)로 40개 모델 전부.
- **지역 컬러 시스템**: 서울 빨강, 경주 황금, 부산 파랑, 제주 초록 (3D 지도의 고원 색과 동일). 페이지 전체 악센트(`--c`)가 지역 색으로 바뀜.
- **지역 페이지 히어로**: 한반도 3D ASCII 지도에서 해당 지역만 밝히고 라벨을 띄움 (heritage.html의 지도 모델 재사용).
- **카드 썸네일도 3D**: 같은 지역의 다른 장소 카드가 각각 정지한 3D 모델이고, 마우스를 올리면/포커스하면 돌기 시작.
- **크림색 택시 카드**: 어두운 페이지에서 단 하나 밝은 블록. 한글을 화면 폭에 맞춰 최대한 크게.
- **OG 카드**: 모델 + 이름 + 단청 5색 바 → SNS 피드에서 즉시 알아보는 일관된 썸네일.

---

## 5. 이번 브랜치에서 구현한 것

### 구현됨 (실제 브라우저로 확인함, 콘솔 에러 없음)
- `scripts/build-pages.js` (Node 표준 라이브러리만): `data/heritage.js` → `places/<key>.html` 40개, `regions/<key>.html` 4개, `places/index.html` 허브, `sitemap.xml`, `robots.txt`. 키 중복, 지역 존재 여부, **모든 키에 3D 모델이 있는지**, 제목·설명 길이, 한국어 조사(으로/로)를 assert로 자체 검사.
- 장소 페이지: 실시간 3D ASCII 모델, EN+KO 설명, "to verify" 표시를 단 방문 정보(운영시간·요금·휴무일·교통), 택시 카드 + 지도 딥링크, 제휴 카드 3개, 광고 슬롯, 같은 지역 9곳(3D 썸네일), FAQ, 3D 체험 링크.
- 박물관 소장품(반가사유상·달항아리 등)은 택시 카드와 "Hotels near"가 **소장처(국립중앙박물관 등)** 를 가리킴.
- 지역 페이지: 지역을 강조한 3D 지도 + 10곳 리스트(설명 포함) + 제휴 + 다른 지역.
- 메타: title/description, canonical, OG/Twitter 카드, hreflang 뼈대, JSON-LD 93블록(파싱 검증), 내부 링크 깨짐 0.
- `og.html` + `scripts/build-og.mjs`: OG 카드 44장 자동 생성 (`og/`, 총 2.7MB JPEG).
- `site.js`: 화면에 보이는 캔버스만 렌더(IntersectionObserver), 30fps 상한, 첫 프레임 분산, `prefers-reduced-motion` 시 정지, 한국어 이름 복사, 제휴 클릭 이벤트 기록.
- heritage.html: 우상단 "Visitor guide →", 장소 패널 "Visitor guide →", 지역 패널 "Travel guide" 링크 추가 (기존 흐름은 그대로).

### 스크린샷
| | |
|---|---|
| 장소 페이지 (데스크톱) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/01-place-desktop.png) | 장소 페이지 전체 ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/02-place-desktop-full.png) |
| 모바일 히어로 (반가사유상) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/03-place-mobile.png) | 모바일 택시 카드 ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/04-place-mobile-taxi.png) |
| 지역 페이지 (경주) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/05-region-desktop-full.png) | 허브 (모바일) ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/06-hub-mobile.png) |
| 기존 3D 체험 → 가이드 링크 ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/07-heritage-guide-link.png) | OG 카드 예시 ![](../og/seokguram.jpg) |

### 로드맵
**2주**
1. 실제 도메인 확정 → `SITE_URL=... node scripts/build-pages.js`, Search Console/Bing 등록, sitemap 제출.
2. "to verify" 항목 40곳 사실 확인(운영시간·요금·휴무일·교통)을 `data/`로 옮겨 편집 가능한 데이터로 분리 (지금은 스크립트 안 `ACCESS` 맵).
3. Klook/Agoda 제휴 가입 후 `PARTNER_ID_TODO` 교체, 개인정보 친화적 분석 도구 연결.
4. 장소별 300–600단어 오리지널 본문(역사·볼거리·팁) 추가: 얇은 콘텐츠(thin content) 리스크 해소.

**2개월**
1. 일본어·번체 중국어·태국어 페이지 (`LOCALES` + 번역 데이터) → 페이지 수 ×4.
2. 일정형 페이지: "1 day in Gyeongju", "Seoul palace pass route" 등 여러 장소를 묶은 롱테일 + 투어 상품 결합.
3. 장소 확장 40 → 100+ (heritage-ascii 스킬로 모델 추가) — 모델 하나가 곧 SEO 페이지 + OG 카드 하나.
4. 시즌 콘텐츠: 벚꽃·단풍·야간개장(경복궁 야간관람, 월지 야경) 랜딩.
5. Core Web Vitals 측정 후 필요 시 히어로 첫 프레임을 정적 이미지로 프리렌더.

---

## 6. KPI · 리스크 · 필요한 외부 작업

### KPI
- Search Console: 색인 페이지 수, 노출수, 평균 순위 (목표 키워드: "{장소} hours", "how to get to {장소}", "things to do in {지역}")
- 오가닉 세션, 페이지/세션 (내부 링크 효과), 택시 카드 복사·지도 클릭 수
- 제휴: `affiliate_click` / 세션, 파트너 대시보드의 전환율·수수료
- 광고 RPM, Core Web Vitals (LCP·INP)

### 리스크
- **사실 정확성**: 운영시간·요금·교통은 확인 전 초안이며 "to verify"로 표시됨. 틀린 정보는 여행자 피해와 신뢰 하락으로 이어짐 → 출시 전 반드시 검증, 정기 갱신 필요.
- **얇은 콘텐츠**: 지금 본문은 장소당 2문장 + 템플릿이라 구글이 저품질로 볼 수 있음. 오리지널 본문 추가가 순위의 전제조건.
- **경쟁**: Trip.com, Klook, TripAdvisor, VisitKorea 자체가 같은 키워드 상위. 차별점은 비주얼 + 택시 카드 같은 유틸리티 + 다국어 롱테일.
- **성능**: 3D 렌더가 저사양 폰에서 CPU를 씀 (화면 밖 정지, 30fps 상한으로 완화).
- **FAQ 리치 결과**: 구글이 2023년부터 FAQ 리치 결과를 대부분 사이트에서 제한해 FAQPage 스키마는 넣지 않음(HTML FAQ만).
- 제휴 링크 공개(disclosure)와 각국 광고 규정 준수 필요.

### 필요한 외부 작업
- 도메인 구입, 호스팅(정적 — GitHub Pages/Cloudflare Pages/Netlify면 충분)
- 제휴 가입: Klook / KKday / GetYourGuide / Agoda / eSIM 사업자 — 각 `PARTNER_ID` 발급
- AdSense 승인 (오리지널 콘텐츠 분량 필요), 개인정보처리방침·쿠키 동의(EU 방문자)
- 콘텐츠: 40곳 방문 정보 검증, 장소별 본문 작성, 번역(ja/zh-Hant/th) — 원어민 감수
- VisitKorea 링크·명칭 사용 관련 이용 조건 확인

---

### 파일 안내
- 생성: `node scripts/build-pages.js` (환경변수 `SITE_URL`), OG 카드: 정적 서버 실행 후 `node scripts/build-og.mjs http://localhost:8802 [chromium 경로]` (playwright-core 필요, 저장소 의존성 아님)
- 진입 페이지: `places/index.html`, `places/gyeongbokgung.html`, `regions/gyeongju.html`, 기존 `heritage.html`
