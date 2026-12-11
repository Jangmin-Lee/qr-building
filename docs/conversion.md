# 전환 측정 / Conversion measurement

목표: 세션의 20%가 전환. 아직 실제 트래픽이 없으므로 이 문서의 모든 수치(기준 전환율 15% 등)는 **가정**입니다.
측정 코드는 `analytics.js` 하나이고, 이벤트 이름 전체 목록은 [analytics-events.md](analytics-events.md)가 기준입니다.

## 1. 전환 정의

세션 안에서 아래 중 하나라도 하면 그 세션은 "전환"입니다. 첫 전환 때 `session_convert`가 **세션당 한 번** 나갑니다.

| type | 원래 이벤트 | 화면 |
| --- | --- | --- |
| `affiliate` | `affiliate_click` | 제휴·예약 버튼(`data-affiliate`, 지금은 자리표시자라 아무 데도 가지 않음) |
| `save` | `place_save`, `list_import` | ♡ 저장(장소 히어로, 모바일 하단 바, 데스크톱 "Save & send to phone" 상자, 장소·Start here·홈 파인더 카드), 공유받은 리스트 가져오기 |
| `share` | `page_share`, `postcard_share`, `postcard_link_copy`, `hangul_card_share`, `hangul_link_copy`, `list_share` | 장소·계절·음식·홈 공유, 엽서·한글 카드 공유와 링크 복사, 내 리스트 보내기(QR·링크 복사·웹 공유) |
| `download` | `postcard_download`, `hangul_card_download`, `card_download` | 엽서 PNG, "I can read …" 카드 PNG, 택시·주문 카드 "Save card for offline" PNG |
| `copy` | `text_copy` | 택시 카드(장소 페이지), 주문 문구(음식 페이지) 복사 |

전환이 아닌 것: `press_text_copy`(보도 문단 복사), `print_click`(인쇄 상품 미리보기), 뉴스레터(엔드포인트 없음).
`place_unsave`, `list_view`, 토스트·"Open My list" 링크 클릭, 공유 링크 환영 줄(`share_landing_*`)도 전환이 아닙니다.

**진짜 저장만 셉니다.** 같은 세션에서 저장한 장소를 모두 다시 취소하면(`place_unsave`, 가져오기 `list_import` 없음) 그 세션의 save는 전환이 아닙니다.
`analytics.js`가 이 세션에 저장한 키 목록(`kia_funnel.saved`, `KIA.netSaves`)을 들고 있다가 비면 `types`에서 `save`를 빼고,
save가 그 세션의 유일한 전환이었으면 `session_unconvert`를 보냅니다. 이벤트 기록(`place_save`·`place_unsave`·`session_convert`)은 지우지 않습니다.
이전 세션에 저장한 장소를 지우는 것은 이 세션의 저장에 영향이 없습니다. 원시 dataLayer로 셀 때는
`session_convert`가 있고 그 뒤에 `session_unconvert`가 없는 세션을 셉니다(뒤에 다른 전환이 오면 `session_convert`가 다시 나감).
타입별 save 비율도 "`place_save` 세션 − 저장을 모두 취소한 세션"으로 셉니다. 타입 목록은 `analytics.js`의 `TYPES`(빌드에서 `CONV`와 일치 검사).

## 2. 퍼널

| 단계 | 기준 이벤트 | 설명 |
| --- | --- | --- |
| 1. landed | `page_view` (세션 첫 번째) | 어느 페이지든 들어옴 |
| 2. viewed place | `page_view`, page가 `/places/<key>.html` (언어 폴더 포함, 목록 페이지 제외) | 장소 가이드를 봄 |
| 3. reached CTA | `cta_view` | 아래쪽 전환 CTA가 화면에 50% 이상 보임. IntersectionObserver, **슬롯별로 페이지당 1회** (`slot`에 슬롯 이름) |
| 4. converted | `session_convert` | 위 전환 정의 |

`cta_view` 대상은 `data-slot`이 있고 전환 `data-track`을 가진 아래쪽 CTA뿐입니다: 택시 카드 복사(`taxi:<장소>`),
"Plan the trip" 제휴 카드(`place:`/`region:`/`season:`/`food:<키>:<상품>`), 음식 주문 카드 복사(`order:<음식>`).
첫 화면의 히어로 CTA(`hero:*`, `region-hero:*`, `season-hero:*`, `food-hero:*`), 첫 화면 요약 띠의 택시 버튼(`strip:taxi`)과 위쪽 공유 버튼(슬롯 없음), 엽서·한글 도구 버튼은
제외합니다. 그래서 "장소를 봤지만 CTA까지 내려가지 않음" = 2단계는 있고 3단계는 없는 세션입니다. 판정은 `analytics.js`의 `lowerCta`.

단계는 순서를 강제하지 않습니다(장소를 안 보고 엽서만 내려받아도 전환). 퍼널 표에서는 "그 단계에 한 번이라도 도달한 세션 수"로 셉니다.

개발용 패널: 아무 페이지에 `?debug=funnel`을 붙이면 이 탭의 퍼널(각 단계 시각·페이지, 전환 type)과 최근 이벤트가
오른쪽 아래에 보입니다. "reached a CTA" 줄에는 처음 본 CTA(data-track·슬롯), 그 아래에는 이 페이지에서 `cta_view`를 보낸 슬롯 목록이 나옵니다. 같은 탭에서 이동해도 유지되고, ✕ 버튼이나 `?debug=0`으로 끕니다.

## 3. 세션·개인정보

- `sid`: 탭마다 임의 UUID(sessionStorage `kia_sid`). 쿠키 없음, 탭을 닫으면 사라짐. 모든 dataLayer 이벤트에 붙습니다.
- `page_view.ref`는 리퍼러의 **호스트만** 보냅니다(경로·쿼리 제외).
- 네트워크 전송 없음. 분석 도구를 연결하기 전까지 모든 것은 `window.dataLayer`에만 있습니다.
- 한계: GA4 세션은 "30분 무활동"으로 끝나고 탭을 넘나듭니다. 우리 `sid`는 탭 단위라서 새 탭으로 연 가이드는 다른 세션입니다.
  연결 후에는 도구의 세션 정의를 쓰고, `sid`는 디버깅·교차 확인용으로만 씁니다.

## 4. A/B 테스트 (로컬)

- `analytics.js`의 `EXPERIMENTS`에 `name: ['a', 'b']`를 추가합니다(첫 값이 대조군). 지금은 비어 있습니다.
- 방문자별 배정은 localStorage `kia_ab`에 저장되어 다시 와도 같습니다. `<html data-ab-name="b">`로 노출되므로 CSS만으로 변형을 만들 수 있습니다.
  JS에서는 `KIA.variant('name')`.
- 강제 지정: `?ab=name:b` (여러 개는 `?ab=x:a,y:b`). 저장되므로 이후 페이지에서도 유지됩니다.
  `EXPERIMENTS`에 선언된 실험과 그 변형만 받습니다. 그 밖의 값은 무시하고, localStorage에 남은 선언되지 않은 실험도 지웁니다.
- 진행 중 실험마다 페이지 로드 때 `experiment_view {exp, variant}`가 나가고, 모든 이벤트에 `ab: "name:b"`가 붙습니다.
- analytics.js는 `<head>`의 첫 스크립트(defer 없음)라서 첫 화면이 그려지기 전에 `data-ab-*`가 붙습니다(깜빡임 없음).

## 5. 연결 후 전환율 계산

### GA4 (GTM 사용 시)

1. GTM에서 "Custom Event" 트리거로 `session_convert`, `cta_view`, `affiliate_click` 등을 GA4 이벤트로 보냅니다.
   `type`, `source`, `ab`를 이벤트 매개변수로 넘기고 GA4에서 맞춤 측정기준으로 등록합니다.
2. `page_view`: GA4 자체 페이지뷰(향상된 측정)를 켜 두면 우리 `page_view`와 중복됩니다. 둘 중 하나만 씁니다
   (권장: GA4 기본 page_view를 쓰고 GTM에서 우리 `page_view`는 보내지 않음).
3. `session_convert`를 **주요 이벤트(key event)** 로 표시합니다. GA4의 "세션 주요 이벤트 비율(Session key event rate)"
   = 주요 이벤트가 1회 이상 있었던 세션 ÷ 전체 세션 = 우리 전환율입니다. 목표 20%.
4. 퍼널: 탐색 분석 → 유입경로 탐색 분석, 단계 = `page_view` → `page_view`(page_location에 `/places/` 포함) → `cta_view` → `session_convert`, "개방형" 유입경로.
5. A/B: `ab` 측정기준으로 세분화해 변형별 세션 주요 이벤트 비율을 비교합니다.

### Plausible

1. 맞춤 이벤트로 `session_convert`를 보냅니다(`plausible('session_convert', {props: {type, ab}})`를 dataLayer 리스너에서 호출).
2. Goals에 `session_convert`를 추가합니다. Plausible의 Goal "Conversion rate" = 목표를 달성한 **고유 방문자** ÷ 전체 고유 방문자입니다.
   세션이 아니라 방문자 기준(일 단위)이라 GA4 수치보다 약간 높게 나옵니다. 보고서에 기준을 함께 적습니다.
3. 퍼널: Funnels에 `cta_view` → `session_convert` 목표를 등록(페이지뷰 목표 `/places/*` 포함 가능).

### 원시 dataLayer로 직접 계산(검증용)

`전환율 = count(distinct sid where event = 'session_convert') / count(distinct sid where event = 'page_view')`.

## 6. 표본 크기 (15% → 20% 검출)

두 비율 비교, 양측 검정, 정규 근사(연속성 보정 없음):
`n = (z₁₋α/₂·√(2p̄(1−p̄)) + z₁₋β·√(p₁(1−p₁)+p₂(1−p₂)))² / (p₂−p₁)²`, 변형(그룹)당 세션 수.

| 기준 p₁ | 목표 p₂ | α=0.05, 검정력 80% | α=0.05, 검정력 90% | α=0.10, 검정력 80% |
| --- | --- | --- | --- | --- |
| **15%** | **20%** | **906** | 1,212 | 714 |
| 15% | 18% | 2,402 | 3,215 | 1,892 |
| 18% | 20% | 6,039 | 8,084 | 4,757 |
| 10% | 15% | 686 | 918 | 540 |
| 5% | 10% | 435 | 582 | 343 |

- 15%→20%를 80% 검정력으로 보려면 **그룹당 약 906 세션, A/B 합계 약 1,812 세션**이 필요합니다.
- A/B 없이 "지금 20%인가"만 볼 때: 전환율 20% 근처에서 95% 신뢰구간 ±2%p에는 약 1,537 세션, ±1%p에는 약 6,147 세션.
- 실험 기간은 최소 1주(요일 효과)로 잡고, 중간에 결과를 보며 멈추지 않습니다(peeking). 기간은 미리 정합니다.

## 7. 타입별 보고 (save만으로 20%를 채우지 않기)

♡ 저장은 클릭 한 번이라 가장 쉬운 전환입니다. 그래서 전체 전환율 하나만 보지 않고 **타입별로 따로** 봅니다.

- 타입별 전환율 = 그 타입의 원래 이벤트(위 §1 표)가 한 번 이상 있었던 세션 ÷ 전체 세션. 한 세션이 여러 타입에 들어갈 수 있으므로 합은 전체율보다 큽니다.
  `session_convert.type`은 **첫** 전환 타입이라서 타입별 비율에는 쓰지 않습니다(먼저 저장하고 나중에 예약 버튼을 누른 세션이 save로만 잡힘).
- 원시 dataLayer: `count(distinct sid where event in CONV[type]) / count(distinct sid where event = 'page_view')`, type마다.
- GA4: 위 원래 이벤트들(`affiliate_click`, `place_save` …)을 각각 주요 이벤트로 두고, 세션 주요 이벤트 비율을 이벤트별로 봅니다.
- 판정: 목표 20%는 **save를 뺀 전환율**(affiliate · share · download · copy 중 하나라도 있는 세션)로 봅니다. 전체율(save 포함)과 save만 한 세션 비율은 함께 적되 따로 표시합니다.
  예: 전체 22%인데 save 제외가 9%라면 "목표 미달, 저장은 많음"으로 보고합니다.
- 개발용 패널(`?debug=funnel`)에 "converted by type: affiliate / save / share / download / copy"가 이 탭에서 일어난 타입마다 ✓로 표시됩니다
  (sessionStorage `kia_funnel.types`, 일어난 순서대로).

## 8. 스크립트로 돌리는 방문 경로 (scripts/journeys.js)

실제 방문자처럼 페이지를 눌러 보고 경로마다 "전환이 정확히 한 번, 맞는 타입으로 나가는가(또는 안 나가야 하는 경로에서 안 나가는가)"를 확인합니다.

```
python3 -m http.server 8971 &      # 저장소 루트에서
PW=/tmp/shot/node_modules/playwright-core node scripts/journeys.js [스크린샷 폴더]
```

- `PW`: playwright-core 경로(설치하지 않고 경로로 넘김), `CHROME`: 크롬 실행 파일(기본 `~/.cache/ms-playwright/chromium-1223/chrome-linux/chrome`), `BASE`: 기본 `http://localhost:8971`.
- 390x844(모바일)와 1440x900에서 22개 경로: 택시 카드 복사, 택시 카드 오프라인 저장, 예약 CTA, 홈 파인더 → 장소 → 저장, 파인더 카드 ♡,
  지역 Start here ♡ → 내 리스트 → 링크 복사, 공유 리스트 가져오기, 하단 바(모바일)/Save & send 상자(데스크톱) ♡, 음식 주문 카드 복사·오프라인 저장,
  엽서 만들기 → 다운로드, 한 세션에 전환 3번(그래도 `session_convert`는 1번, 타입 기록은 3개), 전환이 없어야 하는 이탈 경로 3개(들어왔다 나감, 방문 정보만 읽음, 둘러보기 + 택시 카드 보기만),
  첫 화면 요약 띠의 Copy Korean / Save for offline(`strip:taxi`), ♡ 저장 → 토스트 "Send list to your phone" → mylist.html#send → 링크 복사(`list_share`),
  공유 링크 환영 줄 3개(리스트 → 가져오기, 엽서 → 내 엽서 만들기, 한글 → 레슨 1), 저장 후 취소 = 순 전환 없음(`session_unconvert`).
- 경로마다 검사: `session_convert` 개수와 타입, 콘솔 오류 0, localhost 밖으로 나가는 요청 0(모두 차단하고 기록), 경로별 필수 이벤트(예: `list_share`).
  결과 표를 출력하고 하나라도 실패하면 종료 코드 1.
