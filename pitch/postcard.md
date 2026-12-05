# 기획서: "Make your Korea ASCII postcard" — 바이럴 이름 엽서 생성기

브랜치: `direction/viral-ascii-postcard` · 진입 페이지: `postcard.html` (기존 `heritage.html`에서도 진입)

![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/01-desktop-hero.png)

---

## 1. 한 줄 컨셉 / 타깃 페르소나

**"What's your name in Korean?"**: 외국인이 자기 이름을 입력하면 한글로 바꿔서, 그 한글을 **자기 영문 이름 글자들로 쌓은 ASCII 아트**로 만들고, 경복궁·다보탑·돌하르방 같은 **회전하는 3D ASCII 문화유산 위에** 얹어 인스타 스토리용 엽서 PNG로 만들어 준다. 결과물마다 워터마크와 QR이 붙어서, 공유될 때마다 다시 이 페이지로 사람이 들어온다.

| 페르소나 | 국가(가정) | 무엇을 검색/스크롤하나 | 이 페이지에서 하는 일 |
|---|---|---|---|
| **K-컬처 팬 (16–29세)** | 미국, 필리핀, 인도네시아, 브라질, 멕시코, 인도, 태국 | "my name in korean", "how to write my name in hangul", 아이돌 팬캠, TikTok "name in Korean" 필터 | 이름을 넣고 Neon Seoul 스타일 스토리로 저장, 친구 태그 |
| **방한 예정/직후 여행자 (25–45세)** | 미국, 영국, 호주, 싱가포르, 독일, 프랑스 | "Korea itinerary", "Gyeongbokgung", "Jeju things to do", Pinterest 여행 보드 | 갈 곳(또는 다녀온 곳)을 배경으로 골라 여행 기념 엽서로 공유, 실물 엽서·포스터 구매 |
| **한국어 학습자** | 전 세계 (Duolingo 한국어 학습자층) | "hangul alphabet", "Korean name generator" | 자기 이름의 한글 철자를 확인하고 학습 인증샷으로 공유 |

핵심 통찰: "내 이름이 한국어로 뭐야?"는 K-컬처 입문자가 가장 먼저 하는 질문이고, 답이 **나에 관한 것**이라서 공유 동기가 매우 강하다. 기존 생성기는 텍스트만 돌려주지만, 우리는 **3D ASCII 문화유산이라는 시그니처 비주얼**로 결과를 "자랑하고 싶은 이미지"로 만든다.

## 2. 왜 트래픽이 몰리는가 (획득 채널과 메커니즘)

1. **바이럴 루프 (주 채널)**
   - 결과물 = 광고물. 모든 PNG 하단에 `Make your own postcard →` + URL + **QR**(해당 배경·스타일로 메이커를 여는 링크) + `#KoreaInASCII`.
   - 모바일에서 **Web Share API(파일 공유)** → 인스타 스토리/카톡/WhatsApp에 바로 올라간다. 다운로드 단계가 없어서 이탈이 적다.
   - **Copy link**: `postcard.html?n=Emma&m=moonjar&s=celadon` 형태. 받은 사람이 열면 친구 엽서가 미리 채워진 상태로 보이고, "A friend sent you this postcard. Now make yours" 배너가 뜬다. 보는 순간 바로 만들 수 있는 구조.
   - 루프 지표: K-factor = (공유율) × (공유당 유입). 가정: 공유율 25%, 공유 1건당 신규 0.6명이면 K≈0.15. 단독 바이럴로는 부족하므로 아래 채널로 시드를 넣는다.
2. **SEO (상시 유입)**
   - 타깃 키워드(가정, 검색량 미확인): `my name in korean`, `name in hangul`, `korean name generator`, `write my name in korean`, `korean postcard`, `gyeongbokgung ascii`.
   - 다음 단계에서 **이름별 정적 랜딩 페이지**(`/name/emma/`처럼 상위 1,000개 이름, Node 표준 라이브러리 스크립트로 생성)를 만들면 "emma in korean" 같은 롱테일 검색을 잡을 수 있다. 각 페이지에 그 이름의 한글 철자 + 예시 엽서 + 메이커 CTA를 둔다.
   - 랜드마크별 롱테일: 40개 유산 × "in ASCII / 3D" 페이지(기존 heritage 데이터 재사용).
3. **숏폼 시딩**: 회전하는 ASCII 3D와 한글 이름이 쌓이는 화면 녹화는 TikTok/Reels에 잘 맞는다. 다음 단계에서 **MP4/GIF 내보내기**(이름이 쌓이고 모델이 한 바퀴 도는 3초 영상)를 붙이면 이 채널이 열린다.
4. **파트너십**: 한국관광공사 해외지사·K-컬처 페스티벌(KCON 등) 현장 부스에서 QR로 "내 이름 엽서" 체험 → 현장 프린트. 어학당·한국어 교육 앱 제휴(학습자 인증 이벤트).
5. **커뮤니티**: r/korea, r/kpop, r/Korean 학습 커뮤니티, 여행 Facebook 그룹에 "무료 생성기" 형태로 배포. 가입이 없고 바로 결과가 나와서 커뮤니티 규칙에도 잘 걸리지 않는다.

## 3. 수익 모델

| 수익원 | 방식 | 파트너 유형 | 구현 상태 |
|---|---|---|---|
| **실물 프린트 업셀** | 같은 디자인을 엽서 세트/포스터/토트·티셔츠로 주문 | 프린트 온 디맨드(POD) API 업체, 국내 인쇄소 + 해외 배송, 서울 현장 픽업 매장 | 버튼·목업 구현, 결제는 `PRINT_PARTNER_TODO` 플레이스홀더 다이얼로그 |
| **투어/입장권 제휴** | 배경으로 고른 유산 → "Tours & tickets" 제휴 링크 (경복궁 한복 체험, 제주 투어 등) | OTA 제휴 프로그램(예: Klook, KKday, GetYourGuide 등) | `data-affiliate="klook" data-partner-id="PARTNER_ID_TODO"` 플레이스홀더 |
| **스폰서 스타일/배경** | 지자체·관광공사·브랜드가 "스폰서 배경"이나 시즌 스타일을 제공 (예: 부산 불꽃축제 에디션) | 지자체 관광과, 관광공사, K-브랜드 | 미구현 (테마 객체 하나 추가하면 됨) |
| **프리미엄 내보내기** (선택) | 워터마크 없는 고해상도/영상 내보내기 소액 결제 | 결제 대행 | 미구현. 워터마크가 바이럴 엔진이라 우선순위 낮음 |

수익 추정 (**모두 가정**, 실측 아님):
- 월 방문 20만 → 엽서 생성 40% (8만) → 프린트 클릭 3% (2,400) → 구매 전환 8% (약 190건) × 객단가 가정 20 USD × 마진 40%, 월 약 1,500 USD 수준.
- 투어 제휴: 방문의 1% 클릭 (2,000) × 예약 전환 3% × 커미션 가정 5 USD, 월 약 300 USD.
- 결론: 초기에는 **트래픽 확보 장치**로 보는 게 맞다. 수익은 스폰서 에디션(B2G/B2B)과 현장 프린트(이벤트 부스) 쪽이 더 크다.

## 4. 비주얼 컨셉

- **"내 이름이 한국의 일부가 된다"**: 한글 이름을 이루는 글자 하나하나가 사용자의 영문 이름 철자(E-M-M-A…)다. 가까이 보면 내 영문 이름, 멀리서 보면 내 한글 이름.
- **시그니처 3D ASCII를 그대로 활용**: `heritage3d.js`의 40개 프로시저 모델을 `Heritage3D.create(key).frame()`으로 렌더해 배경에 쓴다. 미리보기는 회전하고, "Pause to pick the angle"로 원하는 각도에서 멈춰 그 각도로 내보낸다.
- **엽서 문법**: "GREETINGS FROM SEOUL, KOREA" 헤더, 지역명이 들어간 **톱니 우표**, 점선 절취선, 하단 QR. 누가 봐도 "한국에서 온 엽서"로 읽힌다.
- **4가지 스타일**
  - Dancheong(단청): 기존 팔레트 그대로, 모델 원색
  - Celadon(청자): 비취색 단색 톤
  - Ink & Hanji(먹·한지): 밝은 한지 바탕에 먹색 모델과 붉은 낙관색 이름. 피드에서 가장 눈에 띈다
  - Neon Seoul: 핑크·시안·옐로 네온, K-팝 팬층용
- 이름은 블록형 "컷아웃 헤일로" + 드롭섀도로 모델 위에서도 읽히고, 긴 이름은 셀을 자동으로 더 촘촘하게 하거나 두 줄로 나눈다.

| Story · Dancheong | Story · Ink & Hanji | Post 1:1 · Celadon |
|---|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/export-story-dancheong.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/export-story-hanji.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/export-square-celadon.png) |

## 5. 이번 브랜치에서 구현한 것 vs 로드맵

### 구현 완료 (실제로 동작)

- **`postcard.html` / `postcard.js` / `postcard.css`**: 정적 페이지, 빌드 없음, 외부 CDN 없음 (기존 `vendor/qrcode.js`, `data/heritage.js`, `heritage3d.js` 재사용)
  - 히어로: 헤드라인, 이름 입력 후 즉시 한글 미리보기(`Brooke → 브루크`), 실제 렌더러로 그린 예시 엽서 3장
  - 메이커: 이름 → 한글 자동 변환 + **수동 수정 필드**(Undo edit), 40개 유산 선택(지역별 그룹) + Surprise me, 4개 스타일, Story 9:16 / Post 1:1
  - 실시간 회전 미리보기(25fps, 화면 밖이면 멈춤, `prefers-reduced-motion`이면 정지 상태로 시작) + 일시정지로 각도 고정
  - **PNG 내보내기** 1080×1920 / 1080×1080 (`canvas.toBlob`), 모바일 **Web Share(파일)**, 공유 링크 복사(받은 사람 화면에 배너와 미리 채운 엽서)
  - 워터마크(URL + `#KoreaInASCII`) + **QR**(해당 배경·스타일로 메이커를 여는 링크)
  - "Your backdrop is real": 고른 유산의 설명, VisitKorea 링크, 투어 제휴 플레이스홀더, 3D 지도로 가는 링크
  - 프린트 업셀: 사용자 디자인이 실시간으로 들어가는 엽서/포스터/티셔츠 목업, `Price: TBD`, 결제는 플레이스홀더 다이얼로그
  - 분석 플레이스홀더: `window.dataLayer`에 `postcard_download`, `postcard_share`, `print_intent`, `affiliate_intent`, `shared_open` 이벤트 기록 (태그 매니저 미연결)
- **`romanize.js`**: 정직한 규칙 기반 로마자 → 한글 변환
  - 1순위: 흔한 이름 약 200개의 관용 한글 표기 (Emma 엠마, Daniel 대니얼, José 호세 …)
  - 2순위: 발음 규칙 (magic-e: Kate 케이트, r 탈락: Harper 하퍼, 받침: Jack 잭, 모음 사이 l 겹침: Olivia 올리비아, 강세 근사: Dylan 딜런 …)
  - 출처를 화면에 표시한다 ("Common spelling" / "Spelled by sound rules, so it may be off"). 한글을 직접 입력하면 그대로 쓴다.
  - 자가 테스트: `node scripts/romanize.test.js` (규칙 40개 케이스 + 엣지 케이스)
- **`heritage.html` 연결**: 우상단 "Your name in Korean ✉" 버튼, 각 유산 패널에 "Postcard with your name ✉"(해당 유산이 배경으로 선택된 상태로 열림). 기존 흐름은 바꾸지 않았다.

| 데스크톱 메이커 | 프린트 업셀 |
|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/02-desktop-maker.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/03-desktop-print-upsell.png) |

| 모바일 히어로 | 모바일 메이커 | heritage.html에서 진입 |
|---|---|---|
| ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/04-mobile-hero.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/05-mobile-maker.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/06-mobile-heritage-entry.png) |

### 2주 로드맵
1. 실제 도메인 확정, `og:image`(대표 엽서), `canonical`, favicon. 워터마크와 QR이 실제 도메인을 가리키게 한다.
2. **영상 내보내기**: `MediaRecorder` + `canvas.captureStream()`으로 3초 회전 WebM/MP4. Reels/TikTok용 핵심 기능.
3. 이름 사전을 상위 1,000개로 확장 (국가별 인기 이름 목록 기반, 한국어 원어민 검수).
4. 분석 도구 연결(GA4 또는 Plausible), 퍼널 대시보드 (방문 → 생성 → 다운로드/공유 → 공유 유입).
5. 모바일 UX: 이름 입력 중에도 미리보기가 보이도록 sticky 미니 프리뷰 배치.

### 2개월 로드맵
1. **SEO 정적 페이지 생성기**(Node 표준 라이브러리): `/name/<name>/` 1,000개, `/place/<key>/` 40개, hreflang으로 영·스페인·포르투갈·인니어 UI
2. POD 파트너 API 연동 후 실제 결제 (주문 시 1080px가 아닌 인쇄용 고해상도 4–6K 렌더)
3. 스폰서 에디션 시스템: 축제·시즌 테마와 한정 배경, 지자체 제안서
4. 현장 키트: KCON·관광박람회 부스용 키오스크 모드 (큰 화면, 즉석 프린트)
5. 개인 사진 없이 "내 여행 루트 엽서": 다녀온 유산 여러 개를 한 장에

## 6. KPI · 리스크 · 필요한 외부 작업

**KPI**
- 생성률: 방문 대비 이름 입력 후 미리보기 생성 (목표 가정 40%)
- 내보내기율: 생성 대비 다운로드+공유 (목표 가정 30%)
- 바이럴 계수 K: 공유 링크/QR 유입(`shared_open`, QR UTM) ÷ 내보내기 수
- 프린트 클릭률 / 투어 제휴 클릭률
- SEO: 이름 롱테일 페이지 노출·클릭 (Search Console)

**리스크**
- **한글 표기 정확도**: 영어 철자는 발음과 다르다. 규칙은 근사치이고 화면에도 그렇게 표시한다. 수동 수정 필드로 대응하고, 사전 확대 시 원어민 검수가 필요하다. 이름의 문화적 기원(스페인어·베트남어 등)에 따라 표기가 달라지는 문제가 있다.
- **폰트 차이**: 한글 굵기가 기기 시스템 폰트(Apple SD Gothic Neo, Malgun Gothic, Noto Sans CJK)에 따라 달라진다. 획을 덧그려 굵게 보정했지만 기기별 결과는 조금씩 다르다. 웹폰트 서브셋을 직접 호스팅하면 해결되지만 용량이 늘어난다.
- **성능**: 저사양 안드로이드에서 1080px 실시간 렌더가 무거울 수 있다 (화면 밖이면 정지, 25fps 상한 적용). 실기기 측정이 필요하다.
- **유행성**: 이름 생성기는 반짝 유행으로 끝나기 쉽다. 시즌 스타일·스폰서 에디션·영상 포맷으로 꾸준히 새로 고쳐야 한다.
- **개인정보**: 이름은 서버로 보내지 않는다(전부 브라우저 처리). 공유 링크에는 사용자가 직접 복사할 때만 이름이 들어간다. QR에는 이름을 넣지 않는다.
- **상표·초상**: 문화유산 형상은 공공 영역이지만, 스폰서 에디션이나 기관 로고를 쓰려면 별도 허락이 필요하다.

**필요한 외부 작업**
- 도메인 구입과 정적 호스팅(GitHub Pages/Cloudflare Pages 등)
- POD/인쇄 파트너 계약, 배송·환불 정책, 사업자/통신판매업 신고, 결제 대행 가입
- 투어 제휴 프로그램 가입 (파트너 ID 발급 후 `PARTNER_ID_TODO` 교체)
- 이름 사전 원어민 검수 (한국어 + 주요 출신 언어)
- 개인정보처리방침·쿠키 고지 (분석 도구 연결 시)
- 관광공사·지자체 제휴 제안서 (스폰서 에디션, 현장 부스)

---
검증: 이 브랜치의 모든 스크린샷은 `python3 -m http.server`로 띄운 실제 페이지를 headless Chromium으로 찍었다. 콘솔 에러는 favicon 404(기존 문제) 하나뿐이다.
