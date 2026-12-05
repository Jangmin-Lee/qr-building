# Learn Hangul with Korea's landmarks — `direction/learn-hangul`

## 한 줄 컨셉 · 타깃
**"한글 24자를 배우면 경복궁이 읽히고, 읽는 순간 3D ASCII 경복궁이 열린다."**
4개 레슨으로 기본 자음 14 + 모음 10 + 음절 블록 조립을 가르치고, 각 레슨의 마지막 문제는 실제 문화유산 이름(`data/heritage.js`의 `nameKo`)을 읽는 것. 맞히면 그 장소의 회전하는 3D ASCII 모델이 잠금 해제된다.

- 타깃: K-pop·K-drama로 한국에 관심이 생긴 영어권 10–30대, 한국 여행을 앞둔 외국인, "Korean alphabet"을 검색하는 입문자.
- 진입 페이지: `hangul.html` (기존 `heritage.html`과 같은 데이터·모델 재사용, 빌드 없음).

## 왜 트래픽이 몰리는가 (메커니즘)
1. **에버그린 검색 수요**: "learn korean alphabet", "how to read hangul", "hangul chart", "korean vowels/consonants", "ㅓ pronunciation" 같은 질의는 계절·유행과 무관하게 꾸준하다. 레슨 본문(자모, 이름, 로마자, 발음 팁, 연습 음절, FAQ)은 전부 **진짜 HTML 텍스트**라 크롤러가 그대로 읽는다. `LearningResource` + `FAQPage` JSON-LD 포함 → FAQ 리치 결과 후보.
2. **"I can read 경복궁" 공유 카드 = 바이럴 루프**: 레슨/퀴즈에서 읽은 유적으로 1080×1350 카드(PNG)를 만들고 Web Share API로 바로 공유. 카드와 링크에는 `?read=gyeongbokgung` 챌린지 파라미터가 붙고, 이 링크로 들어온 친구에게는 "A friend can read 경복궁. Can you?" 배너가 뜬다. 자랑 → 도전 → 학습 → 자랑의 순환.
3. **수집 욕구**: 기본 24자만으로 읽을 수 있는 유적 16곳을 "Landmarks you can read" 컬렉션으로 보여 주고, 퀴즈에서 이름을 읽어 맞히면 하나씩 열린다. 재방문·재도전 동기.
4. **기존 방향과의 결합**: SEO 유적 페이지(round 1)에서 "이 이름 읽는 법 배우기"로, 시네마틱 랜딩에서 "Learn to read it"으로 연결하면 체류 시간과 페이지뷰가 서로 증폭된다.

## 수익 모델 (모두 placeholder, 미계약)
- **한국어 강좌/앱 제휴**: 레슨 완료 직후 "Keep going" 섹션(`data-partner="PARTNER_ID_TODO"`). 학습 의도가 가장 높은 순간에 노출.
- **여행 상품 제휴**: "Read it on the sign: palace tours in Seoul" (`TOUR_PARTNER_ID_TODO`) — 경복궁·창덕궁 투어/한복 체험.
- **디스플레이 광고**: 레슨 2와 3 사이 `AD_SLOT_TODO` 슬롯 1개(레이아웃 시프트 없게 높이 확보).
- 수치 가정(가정): 월 방문 5만 × 레슨1 완료율 40% × 제휴 클릭률 3% = 월 600 클릭. 실제 수수료율·단가는 파트너 확정 후 산정.

## 비주얼 컨셉
- 기존 톤 그대로: 거의 검정 배경 `#05060a`, 단청 팔레트(적·녹·청·황·백), 모노스페이스.
- 히어로: "한글" 두 글자를 단청 색 띠의 ASCII 글리프로 그리고 옆에서 3D ASCII 경복궁이 회전.
- 음절 블록 빌더: 초성(적)·중성(청)·종성(황)을 **색으로 구분한 큰 ASCII 블록**으로 그려, "세로 모음은 오른쪽, 가로 모음은 아래, 받침은 맨 아래" 규칙이 눈으로 보인다. 실제 폰트의 음절도 나란히 표시.

## 구현한 것
| 화면 | 데스크톱 1440×900 | 모바일 390×844 |
|---|---|---|
| 히어로 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-desktop-1-hero.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-mobile-1-hero.png) |
| 레슨 → 유적 읽기 → 3D 잠금 해제 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-desktop-2-lesson-unlock.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-mobile-2-lesson.png) |
| 음절 블록 빌더 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-desktop-3-builder.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-mobile-3-builder.png) |
| 10문항 퀴즈 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-desktop-4-quiz.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-mobile-4-quiz.png) |
| 공유 카드 | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-desktop-5-card.png) | ![](https://github.com/Jangmin-Lee/qr-building/raw/140b7fa/pitch/screens/hangul-card-gyeongbokgung.png) (실제 내보낸 PNG) |

- `hangul.html`: 소개(제자 원리: 발음기관 상형, 가획, 천·지·인), 레슨 1–4, 빌더, 퀴즈, 컬렉션, 카드, 제휴/광고 슬롯, FAQ. 모든 학습 텍스트는 정적 HTML.
  - 레슨 1: ㅏㅓㅗㅜㅡㅣ + ㄱㄴㄹㅁㅅㅇ → **석굴암** (Seokguram, 연음 설명)
  - 레슨 2: ㄷㅂㅈㅎ → **돌하르방** (Dolhareubang)
  - 레슨 3: ㅑㅕㅛㅠ → **경복궁** (Gyeongbokgung)
  - 레슨 4: ㅊㅋㅌㅍ → **창덕궁** (Changdeokgung)
  - 각 레슨 끝: 블록을 탭하면 `ㄱ g + ㅕ yeo + ㅇ ng → gyeong` 식으로 분해, 3지선다로 읽기 → 모델·설명·VisitKorea 링크 공개, "이 글자로 함께 읽을 수 있는 유적" 자동 계산.
- `data/hangul.js`: 자모·개정 로마자 표(초성/종성 대표음), 유니코드 조합/분해, 음절 로마자 변환, 레슨별 학습 자모, 유적 이름 로마자(연음·유음화가 있는 단어는 직접 표기).
- `hangul.js`: ASCII 글자 렌더러(오프스크린 캔버스 → 셀 평균), 빌더, 퀴즈(문항 4유형, 진행·최고점 localStorage, 새로고침해도 이어하기), 컬렉션, 카드(다운로드·Web Share·챌린지 링크 복사), 한국어 TTS 듣기 버튼(ko 음성이 있는 브라우저에서만 표시).
- 접근성: 스킵 링크, 라디오 기반 빌더(키보드 가능), `aria-live` 피드백, progressbar, 포커스 표시, `prefers-reduced-motion` 시 모델 정지·부드러운 스크롤 끔, `lang="ko"` 표시.
- 검증: `node scripts/check-hangul.js` — 유니코드 조합, 로마자, 24자가 레슨에 한 번씩 배정됐는지, 각 레슨 단어가 그 레슨까지의 자모로만 읽히는지, HTML 자모 카드의 로마자가 데이터와 같은지 확인. 헤드리스 Chromium에서 레슨→잠금해제→빌더→퀴즈 10문항 만점→카드 흐름 확인, 콘솔 에러 없음(기존 favicon 404 제외).

## 다음 단계
- 실제 도메인 확정 후 canonical / og:url / 사이트맵, og:image를 카드 PNG로 교체(현재 `pitch/screens/hangul-card-gyeongbokgung.png`를 임시 참조).
- 레슨 5–6: 쌍자음(ㄲㄸㅃㅆㅉ)·복합 모음(ㅐㅔㅘㅝ…) → 숭례문, 첨성대, 훈민정음 해례본 등 나머지 유적까지 읽기 확장.
- 자모별 개별 랜딩(`/hangul/eo` "How to pronounce ㅓ") 정적 생성 → 롱테일 검색 흡수.
- 녹음된 원어민 음성(현재는 브라우저 TTS 의존).
- `heritage.html` 각 유적 패널에 "Learn to read this name" 링크.

## KPI
- 오가닉 검색 유입(“learn hangul” 계열 질의 노출·클릭), 레슨1 시작률 → 레슨4 완료율, 퀴즈 완료율·평균 점수.
- 카드 공유 수 / `?read=` 유입 수(바이럴 계수), 재방문률(localStorage 진행 보유 사용자).
- 제휴 슬롯 CTR. 목표치는 모두 가정: 레슨1 완료 40%, 퀴즈 완료 20%, 카드 공유 5% (가정).

## 리스크
- **발음 설명의 근사성**: 영어 비유(ㅓ ≈ "u" in up 등)는 근사치. 원어민 감수 필요.
- **로마자**: 단어 전체 로마자는 음운 변화를 반영해 수기 표기(예: 한라산 Hallasan, 석굴암 Seokguram). 빌더·퀴즈의 음절 단독 변환은 음운 변화를 반영하지 않으며, 문항도 단독 음절로만 출제.
- **폰트**: 한글 자모 렌더링은 OS 폰트에 의존(헤드리스 환경은 WenQuanYi). 웹폰트 미포함.
- **SEO 경쟁**: 대형 언어 학습 사이트가 상위 점유. 차별점은 3D 유적·공유 카드라 링크 확보가 관건.
- 카드에 표시되는 주소는 `location.host` — 배포 도메인이 정해져야 의미가 있음.

## 외부 작업 필요
- 한국어 강좌/앱, 투어 제휴 계약 및 실제 ID (`PARTNER_ID_TODO`, `TOUR_PARTNER_ID_TODO`), 광고 네트워크 슬롯(`AD_SLOT_TODO`).
- 원어민 한국어 교사 감수(발음 팁, 연습 단어), 가능하면 음성 녹음.
- 도메인·Search Console 등록, 제휴 링크 고지 문구 법무 확인.
