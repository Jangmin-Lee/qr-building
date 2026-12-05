# Shortform Studio — 40개 문화유산을 매일 올릴 숏폼으로

브랜치: `direction/shortform-studio` · 진입점: `studio.html`

## 한 줄 컨셉 · 타깃

**문화유산 3D ASCII 모델을 버튼 하나로 9:16 세로 영상(1080×1920)으로 만들어 주는 브라우저 스튜디오.** 인트로 훅 카드 → 스캔라인으로 드러나는 회전 모델 → 한글·영문 이름 → 데이터에서 뽑은 한 줄 사실 → "Link in bio" 아웃트로까지 자동으로 구성되고, 캡션·해시태그는 클립보드로, 40일치 콘텐츠 캘린더는 CSV로 나옵니다.

- 1차 타깃: **사이트 운영자 본인** — TikTok / Instagram Reels / YouTube Shorts 계정을 매일 같은 톤으로 운영하는 콘텐츠 엔진.
- 2차 타깃: **여행·K-컬처 크리에이터**(외국인 한국 여행 계정, 한국어 학습 계정, 픽셀/ASCII 아트 계정) — 워터마크와 엔드카드를 유지한 채 무료로 쓰고, 그 영상이 다시 사이트로 트래픽을 보냄.

## 왜 트래픽이 몰리는가 (메커니즘)

1. **숏폼은 사이트로 들어오는 가장 큰 무료 유입 경로이고, 이 사이트의 비주얼은 원래 숏폼용이다.** 검은 배경 위에서 색 글자로 회전하는 경복궁은 3초 안에 "이게 뭐지?"를 만든다. 정지 이미지 SEO(1라운드 seo-heritage-pages)가 검색 유입을 받는다면, 숏폼은 아직 한국을 검색하지 않은 사람에게 닿는다.
2. **꾸준함이 알고리즘을 이긴다 → 40일 캘린더.** 항목 40개 × 템플릿 4종이라 운영자가 고민 없이 하루 한 편을 낼 수 있다. 지역을 번갈아(서울→경주→제주→부산) 배치해 피드가 반복되지 않게 했고, 템플릿도 Reveal / Map / Spin을 돌려 같은 형식이 연달아 나오지 않는다. 40일 이후에는 템플릿만 바꿔 두 번째 시즌(40 × 3 = 120편, 가정)으로 재활용.
3. **시청 지속을 노린 편집 문법을 템플릿에 내장.**
   - Spin: "Can you guess what this is?" → 이름은 5초가 지나야 공개되고 그 전엔 `? ? ?`. 끝까지 보게 만들고 댓글로 정답을 맞히게 만든다.
   - Map → place: 한국 지도에서 지역으로 줌인 → 장소 모델로 전환. 외국인이 "그게 한국 어디야?"를 묻기 전에 답한다.
   - 5 to see: 5→1 카운트다운은 저장·공유가 많은 리스트형 포맷.
4. **모든 영상이 사이트 광고다.** 상단 워터마크 `KOREA IN ASCII` + 아웃트로 "All 40 heritage sites… Link in bio →" + 도메인. 크리에이터가 무료로 쓰는 조건이 워터마크·엔드카드 유지라서, 남이 올린 영상도 우리 사이트로 사람을 보낸다.
5. **앱 UI에 안 가리게 설계.** 텍스트는 상단 앱 헤더·우측 버튼·하단 캡션 영역을 피해서 배치하고, 미리보기에서 safe zone 오버레이를 켜서 확인할 수 있다(녹화에는 안 들어감).

## 수익 모델 (모두 자리표시자)

| 상품 | 내용 | 상태 |
|---|---|---|
| 스폰서 시리즈 슬롯 | "10 days of Gyeongju — presented by …" 같은 테마 연재. 인트로/아웃트로 카드와 모든 캡션에 스폰서 표기, 캡션에 `#ad` 자동 추가 | 토글·`?sponsor` 링크 구현, 이름은 `SPONSOR_TODO`, 요율 `RATE_TODO`, 연락처 `CONTACT_TODO` |
| 크리에이터 라이선스 | 워터마크 없는 내보내기, 자기 엔드카드, 클라이언트 작업 상업 사용 | 안내 카드만. `LICENCE_PRICE_TODO`, `LICENCE_CHECKOUT_TODO` |
| 간접 수익 | 숏폼 → 사이트 유입 → 1라운드의 다른 수익 장치(엽서, 아트숍, 여행 플래너 제휴)로 연결 | 다른 브랜치 몫 |

실제 파트너 ID, 가격, 후기, 사용자 수는 넣지 않았습니다.

## 비주얼 컨셉

- 사이트와 같은 언어: 배경 `#05060a`, 단청 5색 띠(`#d9473a #3fa36a #3b7cc4 #e8b23a #f2efe6`), 모노스페이스 타이포.
- **스캔라인 리빌**: 노란 스캔 라인이 위에서 아래로 내려가며 글리프를 드러내고, 아직 안 드러난 부분은 10% 유령처럼 보인다.
- **컬러 블룸**: 렌더러가 이미 계산하는 셀별 색(`out.rgb`)을 한 셀=1픽셀로 찍어 늘려서 글자 뒤에 은은한 색 번짐을 깐다. 압축된 숏폼에서도 얇은 ASCII가 뭉개지지 않게 하려는 것(헤드리스 측정에서 캔버스 블러 필터는 프레임당 약 60ms였고, 이 방식은 그보다 훨씬 가벼움).
- 은은한 CRT 가로줄 + 비네트, 한글 이름은 크게(최대 120px, 길면 자동 축소), 영문은 모노 굵게, 사실 문장은 타자기 효과.
- 글리프 셀은 영상 기준 8px — 폰에서 볼 때 사이트 모바일과 비슷한 밀도.

## 구현한 것

`studio.html` / `studio.js` / `studio.css` (새 파일 3개, 기존 파일 수정 없음). `heritage3d.js`의 모델 40개와 `korea` 지도 모델, `data/heritage.js`를 그대로 재사용합니다.

- 템플릿 4종: **Reveal**(13초), **Spin**(10초), **Map → place**(14초, 지도 모델의 지역 줌 기능 재사용), **5 to see**(21초, 지역별 5곳 카운트다운 — UNESCO 항목 먼저, 나머지는 데이터 순서. 주관적인 "Top" 순위를 주장하지 않도록 "5 places to see"로 표기).
- 모든 프레임이 시간 t의 순수 함수 → 미리보기 = 녹화 결과. 타임라인 스크러버, 재생/일시정지.
- 녹화: `canvas.captureStream(30)` + `MediaRecorder`. H.264 MP4를 우선 시도하고, 안 되면 WebM(VP9/VP8). 진행 바와 남은 시간 표시, 끝나면 다운로드 버튼(`korea-in-ascii-<item>-<template>.mp4|webm`).
- 캡션 내보내기: 훅 + 이름(영/한) + 한 줄 사실 + 시대·장소 + "link in bio" + 해시태그. "Copy caption", "Copy hashtags" (Clipboard API, 안 되면 textarea 선택 복사로 대체). 훅은 직접 고칠 수 있음.
- 콘텐츠 캘린더: 40편(항목당 1편), 시작일 선택, 템플릿·훅 자동 제안, "Open in studio"로 바로 불러오기, CSV 다운로드(캡션 포함, 엑셀용 BOM).
- 딥링크: `studio.html?tpl=map&item=bulguksa`, `?tpl=top5&region=jeju`, `&t=8.5`(정지 프레임), `&sponsor`.
- 접근성: 스킵 링크, 라벨이 붙은 폼, `aria-live` 상태 문구, 포커스 링, 44px 터치 타깃, `prefers-reduced-motion`이면 자동재생 대신 정지 프레임(녹화는 사용자가 누를 때만).
- 훅·캡션 문구는 `data/heritage.js`의 값만 조합합니다(검증 안 된 사실 없음). 시대가 실제 연도/세기가 아닌 항목("Lava tube", "Volcano, 1,947 m")은 연도형 훅을 쓰지 않도록 걸렀습니다.

### 스크린샷

데스크톱 — 스튜디오(Reveal 템플릿, 불국사 다보탑):
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-desktop-studio-reveal.png)

데스크톱 — Map → place, 앱 safe zone 오버레이 켬:
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-desktop-map-safezones.png)

영상 프레임(1080×1920 원본에서 축소): 인트로 훅 · 스캔라인 리빌 · 이름+사실 · Spin 퀴즈 · 지도 · 지역 줌 · 5 to see · 스폰서 아웃트로
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-video-frames.png)

**헤드리스 Chromium에서 실제로 녹화한 WebM 파일**에서 ffmpeg로 뽑은 프레임(Map → place, 성산일출봉):
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-recorded-webm-frames.png)

모바일 390×844 — 5 to see(제주) 미리보기:
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-mobile-top5.png)

콘텐츠 캘린더 (데스크톱 / 모바일):
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-desktop-calendar.png)
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-mobile-calendar.png)

크리에이터·스폰서 섹션(자리표시자):
![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/studio-desktop-partners.png)

### 검증 결과

- 헤드리스 Chromium(playwright, 이 서버의 CPU 전용 환경)에서 녹화 → 파일을 다시 `<video>`로 디코드해 확인:
  - Reveal: 1080×1920, 13.0초, 이 빌드는 H.264가 없어 WebM(VP9) 4.4 MB.
  - Map → place: 1080×1920, 14.1초, WebM(VP9) 7.0 MB, 286프레임(약 20fps).
  - 같은 빌드가 `video/mp4`(코덱 미지정)도 지원한다고 답하지만 실제로는 VP9를 MP4에 담아서, 일부 앱이 거부할 수 있습니다. 그래서 MP4는 H.264(avc1)일 때만 고르도록 했습니다.
- 클립보드 복사, CSV(40행), 캘린더 → 스튜디오 불러오기, reduced-motion 정지 프레임을 스크립트로 확인. 콘솔 에러 없음(favicon 404는 기존 문제).
- 검증 스크립트: `pitch/studio-check.mjs`.

## 다음 단계

1. **실기기 녹화 확인**: 데스크톱 Chrome/Edge(H.264 MP4 기대), iPhone Safari(MP4), Android Chrome. 헤드리스는 CPU 렌더링이라 약 13–20fps였고, GPU가 있는 기기에서 30fps가 나오는지 측정해야 합니다.
2. **프레임 정확 렌더링**: 실시간 녹화 대신 WebCodecs `VideoEncoder` + 작은 MP4 먹서(의존성 없이 직접 작성)로 느린 기기에서도 30fps로 만들기.
3. **일괄 내보내기**: 캘린더 40편을 순서대로 녹화해 ZIP 없이 연속 다운로드.
4. **사운드**: 지금은 무음(트렌드 사운드는 앱 안에서 붙이는 게 도달에 유리). 원하면 저작권 없는 ASCII 타자 소리 트랙 옵션.
5. **도메인 확정**: `studio.js`의 `SITE`(현재 로컬에서는 `DOMAIN_TODO`)와 `heritage.html#항목` 딥링크(1라운드 SEO 페이지가 생기면 그 URL로).
6. 한국어 캡션 버전(국내 계정용), 자막용 SRT 내보내기.
7. 스폰서/라이선스 결제 연동(외부 작업 후).

## KPI (목표치는 모두 가정)

| 지표 | 목표(가정) |
|---|---|
| 게시 빈도 | 40일 동안 하루 1편 이상, 3개 플랫폼 동시 게시 |
| 영상당 평균 조회수 | 첫 시즌 평균 5천 회(가정) |
| 완주율 / 평균 시청 비율 | Spin 템플릿 60% 이상(가정) — 정답 공개 지연 효과 측정 |
| 프로필 → 사이트 클릭률 | 조회수 대비 0.5%(가정), UTM으로 측정 |
| 크리에이터 사용 | 워터마크 달린 외부 영상 월 20편(가정) |
| 스폰서 시리즈 | 첫 시즌 이후 1건 문의(가정) |

## 리스크

- **녹화 품질은 기기 성능에 달림**: 실시간 녹화라 느린 기기·백그라운드 탭에서는 프레임이 빠짐(화면에 "keep this tab visible" 안내). 다음 단계 2번으로 해결.
- **포맷**: H.264 MP4를 못 만드는 브라우저(일부 Chromium, Firefox)는 WebM만 나옴. 플랫폼마다 WebM 업로드 지원 여부가 다르므로(확인 필요) 변환 안내나 WebCodecs 경로가 필요.
- **절차적 모델의 정확성**: 모델은 스케치이지 실측이 아님(푸터에 명시). 숏폼 댓글에서 "실제와 다르다"는 지적이 나올 수 있음 — 오히려 참여 신호지만 문구 관리 필요.
- **플랫폼 의존**: 알고리즘·정책 변화. 3개 플랫폼 동시 게시로 분산.
- **스폰서 표기**: 광고 표시 규정 준수(`#ad` 자동 추가는 했지만 플랫폼별 유료 광고 라벨은 수동).
- **사실 문구**: 데이터 파일의 문장만 쓰므로 원문이 틀리면 그대로 퍼짐 → `data/heritage.js` 검수가 곧 콘텐츠 검수.

## 외부 작업 (사람이 해야 할 일)

- TikTok / Instagram / YouTube 계정 개설, 프로필 링크(link in bio)를 사이트로, UTM 설계.
- 도메인 확정 후 `SITE` 값 교체.
- 스폰서 영업 자료(요율표), 크리에이터 라이선스 가격·약관·결제.
- 실기기(iPhone, Android, Windows/Mac Chrome)에서 녹화 테스트.
- 문화유산 이미지·명칭 사용과 관련해 VisitKorea / 소장 기관 표기 정책 확인.
