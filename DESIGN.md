# DESIGN.md — "AI에게 읽히는 사이트인가"

## 1. 시각 정체성
**메타포: 도서관 장서 카드 + 열람 허가 도장.** AI는 사이트를 "읽는 사람(열람자)"이고, 사이트는 문을 열어 두었는지(robots), 서가 목록을 내놓았는지(sitemap), 안내문을 붙였는지(llms.txt)로 평가받는다. 브랜드 한 곳 = 장서 카드 한 장. 준비도 3항목 = 카드 오른쪽 아래의 **도장 3칸**(찍힘/빈칸/거부).

- 질감: 따뜻한 종이색 바탕, 잉크색 글자, 가는 괘선(1px), 도장은 주홍. 그라데이션과 글로우, 유리효과, 이모지는 쓰지 않고 카드 격자도 남발하지 않는다. 아이콘은 SVG 선 아이콘 6개 이내(점검표의 체크와 엑스, 대시, 그리고 화살표, 복사, 공유).
- 한 화면 한 주장: 홈 첫 화면에 "발견 1개"(예: "AI 답변 상위 20개 브랜드 중 7곳이 llms.txt 없음")를 큰 숫자 + 근거 한 줄 + 측정 주로 둔다.
- 말투: 평서문, 숫자 먼저. "AI가 알려드립니다" 류 금지.
- 출처: 모든 수치 옆 "GenRank.com 2026-W51 측정" 링크.

## 2. 토큰
### 색 (AA 기준: 본문 4.5:1, UI 3:1. WCAG 상대휘도 공식으로 실측, 2026-12-22)
| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| paper | #F6F2EA | #14130F | 배경 |
| card | #FFFDF8 | #1D1B16 | 카드 |
| ink | #1B1A17 | #EDE8DC | 본문 (15.6 / 15.2) |
| ink-2 | #5A5448 | #B5AE9F | 보조 (6.7 / 8.4) |
| rule | #D9D2C3 | #38352C | 장식 괘선 전용(1.35 / 1.5, 정보 전달 금지) |
| ctl | #857E70 | #7C7667 | 입력과 보조 버튼 테두리 (3.6과 4.1 이상, 1.4.11) |
| stamp | #B42318 | #FF8F7A | 강조와 거부 (5.9 / 8.4) |
| ok | #1F6B4A | #6FD0A0 | 허용/준비됨 (5.8 / 9.9) |
| warn | #8A5A00 | #E8B04A | 부분 (5.3 / 9.5) |
| info | #1F4E79 | #8DB8E8 | 링크와 포커스 (7.8 / 9.0) |

CTA 버튼: 라이트는 ink 배경+paper 글자(주 버튼), stamp는 경고나 강조 텍스트에만. 상태는 색+글자+아이콘 모양을 항상 함께 쓴다.

### 타입 (Pretendard Variable, 한글이 잘 읽히고 숫자 정렬이 좋으며 OFL 무료, 자체 호스팅 subset + `font-display: swap`; 코드는 `ui-monospace`)
기본 16px / 줄간격 1.65(한글) / `word-break: keep-all` / 숫자 `tabular-nums`.
스케일(모바일에서 데스크톱까지 clamp): display 44에서 72 (800), h1 28에서 40 (700), h2 22에서 28 (700), h3 18에서 20 (600), body 16 (400), small 14 (400), caption 12.5 (500, 대문자 없음), code 14.
### 간격, 모서리, 그림자
4px 단위(4/8/12/16/24/32/48/72). 모서리: 카드 6px, 버튼과 입력 4px, 도장 원형. 그림자는 거의 없음: 괘선 1px이 기본, 떠 있는 요소(토스트와 메뉴)만 `0 4px 16px rgb(0 0 0/.12)`.

## 3. 화면 와이어 (텍스트)
**공통 헤더**: `[로고 ▢ 읽힘]  브랜드 | 카테고리 | 생성기` + 검색(⌘K). 모바일은 하단 고정 탭 3개(브랜드, 카테고리, 생성기) 높이 56px + 안전영역.

**홈 `/` (6차 개정: 입력이 1순위, 발견은 보조)** 위에서 아래로: eyebrow(측정 주와 출처), 한 줄 설명, **열람 신청서 카드**(도메인 입력 56px + 주홍 CTA, 하드 섀도), "이번 주 발견" 라벨과 발견 문장(숫자만 크게), n과 표본 한계 칩 순서다. 1280px은 왼쪽 입력 카드와 오른쪽 발견 2열. 초기 와이어:
```
측정 2026-W51, GenRank.com
AI 답변 상위 100개 브랜드 중
31곳이 AI 크롤러에 문을 닫았다            ← display, 숫자 stamp색
근거: robots.txt에서 GPTBot 등 차단 (표본 100곳, 점검일 12.22)  [근거 보기]
────────────────────────────────
[브랜드 검색창.................] [점검하기]
────────────────────────────────
이번 주 변화 (3줄 표: 브랜드 / 순위 / 도장3칸 / 지난주 대비)
카테고리별 준비도 (막대 8개, 오른쪽 수치)
[내 사이트 robots.txt와 llms.txt 만들기]
```
**브랜드 상세 `/brand/[id]`**: 장서 카드. 상단 이름과 카테고리, "AI 순위 3위(6곳 중 4곳 언급)". 중단 도장 3칸 + 각 항목 한 줄 판독(예: "GPTBot 허용, ClaudeBot 차단"). 순위와 준비도 점 차트(§5). 하단 "이어 할 일": [수정 파일 만들기](생성기에 값을 채워 이동), [링크 복사], [OG 카드 저장], [다음 주 변화 알림 .ics].
**카테고리 상세 `/category/[key]`**: 제목+준비도 평균, 정렬 가능한 표(순위, 브랜드, 도장3, 점수), "이 카테고리에서 순위 상위인데 준비 안 된 곳" 상단 고정 3개. 페이지네이션 20행.
**생성기 `/generate`**: 2단(모바일은 위아래). 좌: 도메인, 허용할 AI 크롤러 체크 목록(GPTBot, ClaudeBot, PerplexityBot, Google-Extended…), sitemap URL, 사이트 설명와 핵심 링크 입력. 우: robots.txt / llms.txt 탭 실시간 미리보기(코드 블록), [복사] [다운로드]. 아래: 설치 위치 안내 3단계와 [검증하기](붙여넣은 URL 재점검).
**오류/빈 상태**(공통 구조): 도장 아이콘 + 한 줄 원인 + 한 줄 다음 행동 + 버튼.
- 빈 결과: "'○○'로 찾은 브랜드가 없습니다. 철자를 줄이거나 카테고리에서 찾아보세요." [카테고리 보기]
- API 오류: "순위 데이터를 불러오지 못했습니다. 마지막 정상 데이터(W50)를 보여 드립니다." [다시 시도] (캐시 있으면 배너로 대체)
- 한도 초과(429): "오늘 조회가 많아 잠시 쉽니다. 18:00에 다시 열립니다." 저장된 최근 결과 링크.
- 점검 불가(사이트 접속 실패): "robots.txt를 읽지 못했습니다(시간 초과)." 도장 "미확인"(점선 원).
**모바일(390px)**: 단일 열, 좌우 여백 16, 표는 행을 카드형 리스트로 변환(이름과 순위, 도장3 한 줄), 터치 영역 44px 이상, 생성기는 입력 다음에 미리보기가 오는 순서 + 하단 고정 [복사] 바, 가로 스크롤 금지.

## 4. 컴포넌트와 상태
| 컴포넌트 | 로딩 | 빈 | 오류 |
|---|---|---|---|
| Finding(큰 발견) | 숫자 자리 스켈레톤 | 데이터가 없으면 지난 확정 주 표시 | 캐시본과 "지연" 배지 |
| Stamp3(도장 3칸) | 회색 점선 원 3개 | "미확인" | "점검 실패" + 재시도 |
| BrandCard / BrandRow | 스켈레톤 3줄 | 안내문+카테고리 링크 | 행 단위 재시도 |
| RankReadyChart | 축만 먼저 | "표본 5곳 미만" 문구 | 표로 대체 |
| BarList | 막대 회색 | 항목 0 문구 | 숫자 목록만 |
| CodeBlock(+복사) | 줄 스켈레톤 | 기본 템플릿 | 복사 실패 시 전체 선택 |
| Field / Check | — | — | 입력 아래 stamp색 + 아이콘 문구 |
| Banner(주차, 지연, 한도) | — | — | role="status" |
| Toast, Tabs, Button(주/보조/글자), Pagination, ShareButton | | | |

로딩은 200ms 이후에만 스켈레톤 표시(깜박임 방지), 모션은 `prefers-reduced-motion`에서 제거.

## 5. 데이터 시각화 규칙
- 라이브러리 없이 CSS/SVG. 막대는 `div`의 `--v` 변수 폭(%)과 오른쪽 숫자, 점 차트는 인라인 SVG 400×240 viewBox로 스케일.
- **RankReadyChart**: x=AI 순위(1이 왼쪽), y=준비도 0~3(도장 개수). 점마다 도장 수에 따라 모양이 다르다: 3=채운 원, 2=반원, 1=마름모 외곽, 0=× . 색은 보조일 뿐.
- 색만으로 구분 금지: 모든 막대 끝에 값, 범례는 모양+글자, 선 패턴(실선/점선) 병행. 색 3가지 이내(ok, warn, stamp).
- 모든 차트에 `<figure>` + `<figcaption>`(핵심 문장) + `<table>` 대체(시각적으로 숨기지 않고 "표로 보기" 토글). SVG는 `role="img"` + `aria-labelledby`.
- 막대는 0에서 시작, 축 생략 금지. 측정 주와 표본 수를 캡션에 쓴다.

## 6. 접근성과 공유 카드
- 포커스 링 2px `--info` + 2px 오프셋, 키보드만으로 전 기능 사용, 스킵 링크, `lang="ko"`, 다크/라이트 `prefers-color-scheme` + 수동 토글(localStorage).
- 상태 변화는 `aria-live="polite"`, 오류는 입력과 `aria-describedby` 연결, 링크는 밑줄 유지.
- 페이지별 `<title>`, description, canonical, OG. 서버 렌더링 정적 HTML, noindex 없음. 사이트 자체 `robots.txt`, `sitemap.xml`, `llms.txt` 제공(자기 증명, 푸터에 링크).
- **OG 이미지 1200×630 PNG**(동적 생성): 좌측 큰 숫자/도장 3칸, 상단 "읽힘 2026-W51", 하단 도메인 + "출처 GenRank.com". 배경 paper, 글자 ink, 안전여백 64px, 제목 최대 2줄(48px 이상). `og:image:alt` 필수. 브랜드와 카테고리별 개별.

## 7. CSS 변수
```css
@font-face{font-family:"Pretendard Variable";src:url(/fonts/PretendardVariable.subset.woff2) format("woff2-variations");font-weight:45 920;font-display:swap}
:root{
  color-scheme:light dark;
  --paper:#F6F2EA; --card:#FFFDF8; --ink:#1B1A17; --ink-2:#5A5448; --rule:#D9D2C3; --ctl:#857E70;
  --stamp:#B42318; --ok:#1F6B4A; --warn:#8A5A00; --info:#1F4E79;
  --font:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;
  --mono:ui-monospace,SFMono-Regular,Menlo,monospace;
  --t-display:clamp(2.75rem,8vw,4.5rem); --t-h1:clamp(1.75rem,4vw,2.5rem);
  --t-h2:clamp(1.375rem,3vw,1.75rem); --t-h3:1.125rem; --t-body:1rem; --t-small:.875rem; --t-cap:.78rem;
  --lh:1.65; --lh-tight:1.2;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:72px;
  --r-card:6px; --r-ctl:4px; --hit:44px; --maxw:1080px; --pad:clamp(16px,4vw,32px);
  --shadow-pop:0 4px 16px rgb(0 0 0/.12); --ring:2px solid var(--info);
}
:root[data-theme="dark"]{--paper:#14130F;--card:#1D1B16;--ink:#EDE8DC;--ink-2:#B5AE9F;--rule:#38352C;--stamp:#FF8F7A;--ok:#6FD0A0;--warn:#E8B04A;--info:#8DB8E8;--shadow-pop:0 4px 16px rgb(0 0 0/.5)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--paper:#14130F;--card:#1D1B16;--ink:#EDE8DC;--ink-2:#B5AE9F;--rule:#38352C;--stamp:#FF8F7A;--ok:#6FD0A0;--warn:#E8B04A;--info:#8DB8E8}}
body{margin:0;background:var(--paper);color:var(--ink);font:400 var(--t-body)/var(--lh) var(--font);word-break:keep-all;font-variant-numeric:tabular-nums}
:focus-visible{outline:var(--ring);outline-offset:2px}
.card{background:var(--card);border:1px solid var(--rule);border-radius:var(--r-card);padding:var(--s5)}
.bar{height:12px;background:var(--rule);border-radius:2px}.bar>i{display:block;height:100%;width:calc(var(--v)*1%);background:var(--ink)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
```


## 8차 개정 요약
간격 4, 8, 16, 24, 40, 64, 타입 3단(제목 28에서 40, 본문 16, 보조 13.5), 그림자 제거(괘선과 1.5px 테두리), 격자 카드 대신 괘선 목록. 결과는 `.verdict`(큰 등급 `.vscore`, `.checklist` li.ok/warn/bad/na 5~7개와 기호, 색, 글자, 그다음 `.todo` 지금 할 일 1개와 `details.fixcode`). 계산 스크립트: reviews/design-after/contrast.py.


## 9. 반응형 규칙 (개발 24차 기록)

- **기준 폭:** 390px(휴대폰)을 먼저 그리고 넓힌다. 줄바꿈 기준은 `max-width:520px`(입력창과 버튼 세로 쌓기, 상단 메뉴 가로 스크롤), `max-width:359px`(아주 좁은 화면: 메뉴 줄바꿈, 점수 글자 축소), `min-width:640px`(순위 카드 4열), `min-width:720px`(생성기와 카테고리 2열).
- **터치 영역:** 버튼, 메뉴, 입력은 `--hit: 44px` 이상(점검 입력과 버튼은 56px). 예시 도메인 칩만 36px 이지만 칩 사이 간격을 두어 겹치지 않게 한다.
- **화면 순서(휴대폰):** 제목, 한 줄 설명, 입력창과 버튼, 시뮬레이션 안내, 예시 링크, 재방문 안내, 근거 한 줄, 원문 링크 순서다. 결과는 등급, 한 줄 요약, 체크리스트, 지금 할 일, 고칠 파일, 접힌 자세히 보기 순서다.
- **가로 넘침 0:** 표는 `.tablewrap`/`.comparetable`(가로 스크롤 상자) 안에 둔다. 링크 글자는 길어도 줄바꿈되게 `white-space:normal`. 측정은 `scripts/mobile-shots.mjs`(README '모바일 화면').

## 10. 흔한 AI 디자인을 피한 점 (체크리스트)

- [x] 장식용 그라데이션 없음 (로딩 자리표시와 선택 화살표만)
- [x] 이모지 없음 (상태는 글자 + ○ ✕ 도장)
- [x] 왼쪽 색 띠 카드 없음 (실선 목록, 강조는 "지금 할 일" 한 칸)
- [x] 똑같은 카드 격자 없음 (번호 목록과 표 중심)
- [x] 유리 효과와 블러, 큰 그림자 없음
- 스크린샷: `docs/screens/home-390.png`, `result-390.png`, `compare-390.png`

## 11. design-v3: 열람 허가증 (2026-12-23)

- **정보 구조가 메타포를 말한다.** 결과 = 열람증 한 장: 인덱스 탭 `열람 허가증`, 측정 주와 점검 시각, 도메인, 등급명과 도장, 라벨이 붙은 도장 3칸, 원문 링크와 같은 칸의 GenRank 순위, '집계' 한 줄, 지금 할 일로 이어진다. 폼은 증서 아래 접는다(`details.recheck`).
- **등급명(이름만 변경, 판정 로직 불변):** good은 열람 허가, fair는 조건부 허가, poor는 열람 불허, na는 심사 보류다. 문장 판정(`잘 읽혀요` 등)은 그대로 아래에 둔다.
- **'제N호'는 쓰지 않는다**(GenRank 측정 주와 혼동). 증서에는 측정 주와 점검 시각만.
- **홈:** H1 유지(검색 노출), '92곳 중 34곳' 문장을 H1 바로 아래 큰 리드로, 시뮬레이션 안내는 `details.simnote` 로 접되 요약 줄에 '5회(응답 코드만)'를 남겨 고지 유지, 원문 링크는 `nav.srclist` 목록으로 분리.
- **다크=밤의 열람실:** 종이색 라이트가 원형이고 다크는 같은 증서의 반전. 다크에서도 증서 테두리와 탭, 괘선을 유지해 윤곽이 보인다. 새 색 없음.
- **증거:** `docs/screens/{cert,home}-{320,390,768,1280}-{light,dark}.png`, `scripts/design-shots.mjs`(넘침 0 측정).

## 12. AI 출입 명부 (2026-12-24)

- 열람 허가증과 같은 언어를 씁니다. ink 테두리, 인덱스 탭, 괘선, 아래쪽만 점선으로 끊은 명부입니다.
- AI 여섯 곳의 도장은 AI 이름과 기호를 함께 적습니다. 막았는데 실림은 채움과 '실림', 열려 있고 실림은 실선과 ○, 막음과 열림은 실선과 글자, 뺀 곳과 각주 없음은 점선과 – 입니다. 범례와 읽어 주는 글을 둡니다.
- 출처 원문 링크와 측정 주는 명부 머리말 맨 위에 둡니다.
- 900px 이상에서는 왼쪽에 집계 쪽지(고정), 오른쪽에 답변을 둡니다. 카드 격자는 쓰지 않습니다.
- 도장은 각주 주소와 사이트에만 찍고 브랜드 이름에는 찍지 않습니다. 글 제목과 작성자는 보여 주지 않습니다.

## 13. 문과 도장 (2026-12-24)

- 홈의 문은 낮게 두고 바로 아래에 하는 일 한 줄, 입력창, 예시를 놓습니다. 390x844에서 접히기 전에 보여야 합니다.
- 점검 결과는 네 문을 맨 위에 크게 둡니다. robots.txt는 달라지는 줄만 보이고 전체 파일은 접습니다.
- '이 줄을 올리면' 미리보기는 도장으로 바뀐 곳을 보입니다.
