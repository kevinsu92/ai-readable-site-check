# AI에게 읽히는 사이트인가

**배포 전날, 쇼핑몰·블로그 운영자가 “AI 검색에 내 사이트가 읽히는지” 1분 만에 확인하고, 고칠 robots.txt·llms.txt를 바로 복사해 가는 도구.**

- **배포:** https://ai-readable-site-check.vercel.app
- **배포본 자체 점검 100점:** [/check?domain=ai-readable-site-check.vercel.app](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app) (AI 크롤러 9종 허용, robots.txt·sitemap·llms.txt·https 모두 확인, 2026-12-22 확인)
- **자체 배지:** [![AI 열람 허가 배지](https://ai-readable-site-check.vercel.app/api/badge?domain=ai-readable-site-check.vercel.app)](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app)
- **저장소:** https://github.com/kevinsu92/ai-readable-site-check

## 무엇인지

[GenRank.com](https://www.genrank.com)의 AI 추천 순위와 각 브랜드 사이트의 AI 크롤러 준비도(`entity.site.reading`: robots.txt · AI 크롤러별 허용 · sitemap · llms.txt · https)를 나란히 보여 주고, 내 사이트를 점검해 `robots.txt` · `llms.txt` 를 만들어 주는 Next.js(App Router, TypeScript) 앱입니다. 대부분의 페이지는 정적 생성 + ISR 이고, 도메인 점검(`/check?domain=`)·`/api/check`·`/api/og` 와 처음 열리는 브랜드 페이지는 서버에서 실행됩니다. 서버 코드(`src/lib/genrank-api.ts`)가 GenRank API를 6~24시간 주기로 읽어 순위·측정 주·인용 출처를 만들고, 실패하면 `data/derived` 저장본으로 되돌아갑니다(화면에 어느 쪽인지 표시). 키는 서버에서만 쓰며 브라우저로 나가지 않습니다. 키가 없어도 저장본으로 구동됩니다.

**결과에서 바로 고치기:** 점검 결과의 '지금 할 일' 카드에서 `robots.txt 복사`·`다운로드`·`프롬프트 복사(코딩 도구용)` 버튼으로 수정안을 그 자리에서 가져갑니다. llms.txt도 같은 화면에서 복사합니다.

## 실행

```bash
npm ci          # package-lock.json 기준 설치
npm run dev        # http://localhost:3000
npm run build && npm start   # 빌드 결과 확인(키가 없으면 저장본으로 동작)
npm run typecheck
npm test           # 단위 테스트 (node:test, 추가 의존성 없음, Node 22.18+)
```

**배포 주소 설정:** canonical·sitemap·OG·llms.txt 의 주소는 `NEXT_PUBLIC_SITE_URL` → (Vercel) `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → `http://localhost:3000` 순서로 정합니다. Vercel에서는 자동으로 잡히지만, 커스텀 도메인을 쓰면 `NEXT_PUBLIC_SITE_URL=https://내도메인` 을 설정하세요(공개돼도 되는 값). 아무것도 없으면 로컬 빌드는 경고만 내고, **Vercel·CI 빌드는 localhost 가 박히는 것을 막기 위해 실패**합니다.

배포 후 체크리스트: `curl -s https://내도메인/sitemap.xml | head` 로 도메인이 맞는지, `/robots.txt` 에 AI 크롤러 허용 규칙이 있는지 확인하세요.


## 쓴 GenRank API 경로 (서버 코드에서 실제 호출 — `src/lib/genrank-api.ts`)

| 경로 | 용도 | 호출하는 곳 |
|---|---|---|
| `/categories/{key}/rankings` | 카테고리 순위·측정 주 | `category/[key]/page.tsx` |
| `/runs` | 최신 완료 측정 주, 새 주가 나오면 안내 | `app/page.tsx` |
| `/entities/{id}/overview` | 브랜드 순위·사이트 읽기·인용 출처·함께 언급·4주 추세 | `brand/[slug]/page.tsx` |
| `/entities/search?domain=` | 입력한 도메인이 GenRank 브랜드인지, AI 답변 인용 횟수(이어서 `overview`) | `api/check/route.ts` |
| `/categories/{key}/citations`, `/sources` | 인용 출처 집계 | `scripts/sources.mjs` |

호출은 모두 `src/lib/genrank-api.ts` 가 하고, 화면용으로 바꾸는 코드는 `src/lib/live.ts` 입니다(위 파일 경로는 `src/app/` 기준).

갱신 주기:

- 카테고리 순위·`/runs`: ISR 6시간
- 브랜드 `overview`: 첫 방문 뒤 24시간
- 도메인 검색(`/api/check`): 도메인당 24시간 메모리 캐시
- 인용 출처 집계 스크립트: 주 1회

- 키는 `GENRANK_API_KEY`(서버 환경변수)에서만 읽고 브라우저 번들·로그·응답에 넣지 않습니다. 모든 요청은 `Authorization: Bearer`, `language=ko`, 8초 제한, ETag/304, 429 `Retry-After` 처리, `X-Quota-Remaining` 이 기준(기본 150, 일 한도가 작은 키는 15%) 아래면 호출을 멈추고 저장본으로 되돌아갑니다. 인스턴스당 분당 20회 상한.
- 키가 없거나 호출이 실패하면 화면은 `data/derived` 저장본으로 되돌아가고, 각 표 아래에 `GenRank.com에서 읽음 · 측정 주` 또는 `저장해 둔 값 · 이유`가 표시됩니다.
- 로컬에서 모의 서버로 시험할 때는 `GENRANK_API_BASE=http://127.0.0.1:포트/api/v2` 를 쓸 수 있습니다(공식 주소와 로컬 주소만 허용).
- 빌드 때는 순위·runs(약 20회)만 읽고, 브랜드 overview·도메인 검색은 첫 방문 때 읽습니다(쿼터 보호).

## 핵심 발견과 화면

> **핵심 발견** — AI가 가장 많이 인용하는 국내 사이트 100곳 중 robots.txt를 확인한 92곳에서 **34곳(37%, 95% 신뢰구간 28~47%)이 AI 크롤러를 robots.txt로 막았다**(GPTBot·ClaudeBot·Google-Extended·PerplexityBot 중 하나 이상). 인용 횟수로 가중하면 56%(네이버 계열을 빼면 32%). 순위 집계 2026-12-20 주, 직접 확인 2026-12-22. 출처: [GenRank.com](https://www.genrank.com). 수치는 `data/FINDINGS.md`·`data/derived/stats.json` 기준이며 빌드 때 화면에 다시 만들어집니다.

| 홈(서버 렌더 입력창·예시 링크) | 점검 결과(같은 카테고리 비교) | 크롤러별 차단 현황 |
|:---:|:---:|:---:|
| <img src="public/screenshots/home-390.png" width="250" alt="홈 390px"> | <img src="public/screenshots/check-390.png" width="250" alt="점검 결과 390px"> | <img src="public/screenshots/crawlers-390.png" width="250" alt="크롤러별 390px"> |

| 생성기 | 카테고리 |
|:---:|:---:|
| <img src="public/screenshots/generate-390.png" width="250" alt="생성기 390px"> | <img src="public/screenshots/category-390.png" width="250" alt="카테고리 390px"> |

(모바일 390px 화면, Playwright 캡처.)

**써 보는 순서(홈에서 끝납니다):** 도메인 입력 또는 “예: daangn.com 눌러 보기” → 점수·AI 크롤러 9종 판정 → **같은 카테고리 AI 추천 상위 10곳과 준비도 비교**(GenRank 브랜드일 때) → robots.txt·llms.txt 수정안 복사 → 결과 링크 공유(공유 카드 OG) · 지난번 대비 · 한 달 뒤 재점검 `.ics`. 요소에는 `data-testid`(`domain-input`, `example-domain`, `check-submit`, `check-result`, `compare-card`, `copy-robots-txt`, `share-link`)가 붙어 있습니다.


## 화면 증거: 열람 허가증 · 라이트/다크 · 반응형 (design-v3)

결과 화면의 주인공은 점수가 아니라 **열람 허가증 한 장**입니다(호수 없이 GenRank 측정 주와 점검 시각 · 도메인 · 등급명과 도장 · 도장 3칸(robots·sitemap·llms.txt, 라벨 포함) · GenRank 순위와 원문 링크). 등급명은 기존 3단 점수 라벨의 이름만 바꾼 것입니다(90점 이상 열람 허가 · 60점 이상 조건부 허가 · 그 아래 열람 불허 · 점수 없음 심사 보류). 심사 환경이 라이트인지 다크인지 알 수 없어 둘 다 같은 증서로 그렸습니다(`prefers-color-scheme` 에뮬레이션 캡처).

| 열람 허가증 390px 라이트 | 열람 허가증 390px 다크 |
|---|---|
| <img src="docs/screens/cert-390-light.png" width="300" alt="열람 허가증 390px 라이트"> | <img src="docs/screens/cert-390-dark.png" width="300" alt="열람 허가증 390px 다크"> |

| 홈 390px 라이트 | 홈 390px 다크 |
|---|---|
| <img src="docs/screens/home-390-light.png" width="300" alt="홈 390px 라이트"> | <img src="docs/screens/home-390-dark.png" width="300" alt="홈 390px 다크"> |

반응형(320 · 390 · 768 · 1280px, 라이트·다크 각각): `docs/screens/cert-{320,390,768,1280}-{light,dark}.png`, `home-{320,390,768,1280}-{light,dark}.png`. 가로 넘침은 16개 조합 모두 0px(`scripts/design-shots.mjs`가 캡처와 측정을 함께 합니다).

'집계' 한 줄(허가증 아래쪽)은 `data/derived/ua-probe.json`의 인용 상위 100곳 값(판정 가능 87곳 중 17곳, 19.5%)을 그대로 쓰며 사이트 이름은 밝히지 않습니다.

## 모바일 화면 (390px)

실제 서버(`npm run build && npm run start`)에서 390px 폭(터치 기기 설정, 2배 해상도)으로 찍은 화면입니다. 숫자는 GenRank API 키 없이 저장해 둔 값으로 그린 화면이라 결과 카드에 "저장해 둔 값"이라고 표시됩니다.

| 홈(입력창·예시·재방문 안내) | 점검 직후 첫 화면(결과 도장이 맨 위) | 점검 결과 전체 | 같은 카테고리 비교 |
|---|---|---|---|
| ![홈 390px](docs/screens/home-390.png) | ![결과 첫 화면 390px](docs/screens/result-firstscreen-390.png) | ![결과 390px](docs/screens/result-390.png) | ![비교 390px](docs/screens/compare-390.png) |

점검이 끝나면 좁은 화면(640px 이하)에서는 입력창이 아니라 결과 도장(점수·판정)이 첫 화면 맨 위에 오도록 자동으로 스크롤합니다. `scripts/mobile-shots.mjs` 가 이 위치(위쪽 80px 이내)도 검사합니다.

**가로 넘침 0 측정:** `scripts/mobile-shots.mjs` 가 위 화면을 다시 찍고, 홈·`/check`·`/categories`·`/crawlers`·`/generate`·`/about`·카테고리 페이지에서 `document.documentElement.scrollWidth - 390` 을 재서 1px 이라도 넘치면 종료 코드 1 로 끝납니다. 마지막 측정(2026-12-23): 8개 화면 모두 0px.

```bash
npm i --no-save playwright-core && npx playwright-core install chromium
npm run build && npm run start -- -p 3000     # 다른 터미널
BASE_URL=http://localhost:3000 node scripts/mobile-shots.mjs
```

반응형 규칙(기준 폭·터치 영역 44px·화면 순서)은 [DESIGN.md §8](DESIGN.md) 에 있습니다.

## 흔한 AI 디자인을 피한 점

| 피한 것 | 이 앱의 선택 | 확인할 곳 |
|---|---|---|
| 보라·파랑 그라데이션 배경 | 종이색 바탕 + 검정 잉크 + 붉은 도장색 하나. 장식용 그라데이션 없음(로딩 자리표시와 선택 상자 화살표에만 씀) | `docs/screens/home-390.png` |
| 이모지 아이콘 | 그림 이모지(😀 류) 0개. 상태는 글자(열림·주의·막힘)와 ○ ✕ 도장 모양으로 | `docs/screens/result-390.png` |
| 왼쪽 색 띠가 붙은 카드 | 결과는 카드가 아니라 가는 실선으로 나눈 한 줄 목록. "지금 할 일" 한 칸만 강조 | 같은 화면 |
| 똑같은 카드 격자 | 순위는 번호가 붙은 목록, 비교는 표. 카테고리 목록만 타일 | `docs/screens/compare-390.png` |
| 유리·블러·큰 그림자 | `backdrop-filter` 없음, 그림자는 입력 포커스 링뿐 | `src/app/globals.css` |

## 페이지별 title · description · og:image

배포본과 같은 빌드에서 읽은 값입니다. 모든 페이지에 canonical 이 있고 `npm run test:meta` 가 고유성(title·description·og:image 중복 없음)을 검사합니다.

| 페이지 | title | description 길이 | og:image |
|---|---|---|---|
| `/` | AI에게 읽히는 사이트인가 — AI 추천 순위 × 크롤러 준비도 | 121자 | `opengraph-image` |
| `/check` | AI 크롤러 차단 확인 — 내 사이트 GPTBot·ClaudeBot 점검 | 121자 | `opengraph-image` |
| `/generate` | llms.txt 만드는 법 · robots.txt GPTBot 허용 설정 생성기 | 110자 | `opengraph-image` |
| `/crawlers` | AI 크롤러별 허용·차단 현황 — GPTBot·ClaudeBot 표본 집계 | 106자 | `opengraph-image` |
| `/categories` | 카테고리별 AI 크롤러 열림 점수 — 상위권 vs 하위권 | 111자 | `opengraph-image` |
| `/about` | 방법·표본·한계 | 62자 | `opengraph-image` |
| `/category/[key]` | `{카테고리} AI 추천 상위 N곳, AI 크롤러에 열려 있을까` | 약 110자 | 페이지별 `opengraph-image` |
| `/brand/[slug]` | `{브랜드} AI 추천 {카테고리} {순위}위, 사이트는 AI에 열려 있을까` | 약 90자 | 페이지별 `opengraph-image` |

## GenRank 원문 링크는 어디에 있나

숫자나 행 바로 옆에 해당 GenRank 페이지 링크를 서버가 만든 HTML 에 직접 넣었습니다(링크 글자는 "원문: 쇼핑 앱 순위 · GenRank.com" 형태).

| 화면 | 링크 위치 | 대상 |
|---|---|---|
| 홈 | 근거 한 줄 아래 "원문 보기" 5개 | `/ko-kr/c/{key}` 4곳 + `/ko-kr/sources` |
| `/check` | 한 줄 요약의 GenRank 순위·인용 줄, 비교표 아래, GenRank 정보 블록 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/categories` | 카테고리 타일마다 | `/ko-kr/c/{key}` |
| `/category/[key]` | 브랜드 행마다, 표 아래 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/brand/[slug]` | 읽기 결과·카테고리 순위 블록 아래 | `/ko-kr/e/{slug}` |
| `/crawlers` | 인용 출처 행마다, 표 아래 | `/ko-kr/e/{slug}`, `/ko-kr/sources` |

## AI 봇이 보는 내 페이지 (`src/lib/bot-view.ts`)

점검 결과의 "AI 봇이 보는 내 홈페이지" 칸은 사람이 보는 화면과 **JavaScript 를 실행하지 않고 HTML 만 읽었을 때 남는 글자**를 나란히 따져 보게 합니다.

- 서버가 GPTBot 을 흉내 낸 요청 1회(끝에 `GenRankCheck-Simulation` 표시, 기존 SSRF 방어 `safeGet` 재사용, 본문 최대 200KB·총 6초)로 홈페이지 HTML 을 받아 `extractBotView` 로 제목·meta description·h1~h3·본문 앞 300자·링크 수·JSON-LD 개수·noscript 글자·스크립트 비율·**읽히는 글자 수**를 뽑습니다. 저장하지 않습니다. **시뮬레이션을 끄면(`probe=0`) 이 요청도 보내지 않습니다.** 공유 카드(`/api/og`)는 링크에 `probe=1` 이 있을 때만 이 요청을 보내고, 없으면 글자 수 줄을 빼고 그립니다.
- `judgeBotView` 는 단정하지 않고 근거 수치와 함께 ‘의심’만 냅니다: 읽히는 글자 50자 미만 → "AI 봇에게 비어 보이는 사이트일 수 있어요", 300자 미만이면서 스크립트가 HTML 의 50% 이상이거나 5개 이상 → "JavaScript 로만 그린 내용이 많을 수 있어요". 이 기준은 이 앱이 정한 경험칙이며 외부 연구로 검증된 임계값이 아닙니다.
- 근거(귀속 유지): Vercel 의 2024-12-17 글은 그 시점에 GPTBot·ClaudeBot·PerplexityBot 등은 JavaScript 를 실행하지 않았고 Gemini·AppleBot 은 실행했다고 보고합니다. 2024년 12월 관측이라 지금은 다를 수 있고, 이 앱은 봇별 현재 동작을 주장하지 않습니다.
- "지난번 대비" 비교에 ‘AI 봇이 읽는 글자’ 변화가 들어가고, 공유 카드에도 글자 수가 들어갑니다.
- 테스트: `src/lib/__tests__/bot-view.test.ts` (추출·판정·닫히지 않은 태그/거대한 입력의 처리 시간·엔티티).

## 점검 결과의 읽는 법 (항목 3단 설명 · 프롬프트 복사 · 원 응답)

- **홈이 막힌 것과 일부 경로만 허용을 구분합니다.** robots.txt 가 `Disallow: /` 인 봇은 ‘홈(/) 차단’으로 판정하고, 같은 그룹에 `Allow: /경로/` 가 있으면 "일부 경로만 허용해요(예: …)"를 덧붙입니다(`allowedPaths`, 테스트: `robots-parse.test.ts`·`report.test.ts`). 전부 막았다고 단정하지 않습니다. 허용 경로가 일부 섞인 실제 사례(당근 robots.txt)로 확인했습니다.
- 체크리스트 항목마다 ‘왜 중요하고 어떻게 고치나요’(`src/lib/guide.ts`)와 **원 응답**(상태 코드·콘텐츠 유형·최종 호스트·본문 앞 300자, 저장하지 않음)을 펼쳐 볼 수 있습니다.
- **프롬프트 복사**: 점검 요약 + 고칠 파일 전문을 담은 지시문을 Claude Code·Cursor 같은 코딩 도구에 붙여 넣을 수 있습니다(`buildAgentPrompt`).
- 통계 블록(홈 두 줄, `/crawlers` 주요 표)마다 ‘공유’ 버튼이 그 블록으로 바로 가는 링크를 복사합니다.
- 같은 카테고리 비교가 표본 3곳 미만이면 평균 대신 비교 가능한 곳과 이유·다음 행동을 보여 줍니다.

### 한계 (먼저 읽어 주세요)

- 표본(화면과 같은 한 줄): 브랜드 조회 635 → 사이트 저장 165 → 직접 확인 156 · 인용 상위 100개 도메인 중 robots.txt 확인 92. 일부 카테고리의 상위권이라 대형·공식 사이트로 쏠려 있고 신뢰구간이 넓습니다. llms.txt 보유율은 직접 확인한 브랜드 사이트 기준 45%(71/156곳) 하나만 대표값으로 씁니다(순위 구간별 41%·47%는 구간별 값).
- 상관은 인과가 아닙니다. robots.txt 차단은 학습·검색 이용 허용 여부나 법적 효력을 뜻하지 않습니다.
- 준비도 점수(0~100)는 이 앱이 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다. 자세한 내용은 `/about`.

### 배포 후 체크리스트

1. 주소 설정: Vercel 기본 도메인에서는 `NEXT_PUBLIC_SITE_URL` 없이도 `VERCEL_PROJECT_PRODUCTION_URL` 로 자동 폴백되어 동작합니다(현재 배포가 이 방식). 커스텀 도메인을 쓸 때만 `NEXT_PUBLIC_SITE_URL=https://내도메인` 을 설정하세요. 어느 쪽도 없으면 Vercel·CI 빌드는 실패합니다.
2. `curl -s https://ai-readable-site-check.vercel.app/sitemap.xml | head` (내 배포면 내 도메인) 로 도메인이 맞는지 확인
3. `https://내도메인/robots.txt` 에 AI 크롤러 허용 규칙, `/llms.txt` 에 절대 주소 링크가 있는지 확인
4. 푸터의 “이 사이트의 AI 준비도”가 100점(https)인지 확인
5. `/check?domain=내도메인` 으로 자기 점검(배포본은 100점), 공유 카드(OG) 미리보기 확인

## 데이터 갱신

두 층으로 갱신됩니다.

1. **화면 수치(자동):** 배포된 서버가 ISR 주기(`src/lib/genrank-api.ts` 의 `REVALIDATE` — 순위·runs 6시간, 브랜드 overview 24시간)마다 GenRank API를 다시 읽습니다. 새 주 측정이 나오면 늦어도 6시간 안에 카테고리 순위·측정 주가 바뀝니다. 설정 파일(`vercel.json`)은 필요 없습니다. Vercel 프로젝트 환경변수에 `GENRANK_API_KEY` 를 넣어야 활성화되고, 없으면 저장본으로 동작합니다.
2. **분석 표본·발견(주 1회):** `data/derived` 의 통계(인용 출처 차단 비율 등)는 수집·직접 확인이 필요해 `.github/workflows/refresh.yml` 이 주 1회(월요일 12:00 KST)·수동으로 수집→분석을 돌려 아티팩트로 올립니다. 검토 후 `data/derived` 를 갱신해 커밋하세요.

수동 절차(키 필요):

1. https://www.genrank.com/api-key 에서 본인 키(`grk_…`)를 발급합니다(무료).
2. `.env` 에 `GENRANK_API_KEY=grk_...` 를 적습니다(커밋 금지, `.gitignore` 포함).
3. 수집: `node scripts/collect.mjs` → `data/raw/**`, 이어서 `scripts/sources.mjs`, `scripts/probe.mjs`, `scripts/analyze.mjs`.
4. `data/derived/dataset.json`·`stats.json` 이 갱신되면 `npm run build` 후 배포합니다.

### `data/derived/dataset.json` 계약

`src/lib/types.ts` 의 `Dataset` 참고. 요약:

| 필드 | 내용 |
|---|---|
| `meta` | `week_start`, `methodology_version`, `language`, `generated_at`, `reading_measured`(월), `sample`(실데이터면 false) |
| `categories[]` | `key`, `name`, `total`, `rankings[]`(`id`,`rank`,`score`,`previous_rank`) |
| `brands[]` | `id`, `slug`, `name`, `host`, `reading`(robots·crawlers·sitemap·llms_txt·https 또는 null), `categories[]` |
| `findings[]` | 홈에 보여 줄 핵심 발견(`label`,`value`,`detail`) |

## 수집 스크립트가 쓰는 GenRank API 경로 (주 1회 분석용)

`scripts/` 의 수집 스크립트는 분석용 표본을 만들기 위해 아래 경로를 따로 부릅니다(화면을 그리는 서버 호출은 위 “쓴 GenRank API 경로” 표).

| 경로 | 용도 |
|---|---|
| `/categories` | 카테고리 목록 |
| `/categories/{key}/rankings` | 주간 순위 (순위·전주 순위) |
| `/entities/{id}/overview` | 브랜드 종합 + `entity.site.reading` |
| `/sources`, `/categories/{key}/citations` | 인용 출처 도메인 |

모든 요청은 `Authorization: Bearer`, `language=ko`. 한도에 맞춰 응답을 파일로 캐시합니다. 문서: https://www.genrank.com/api/v2/docs.md

## 화면과 URL

| URL | 내용 |
|---|---|
| `/` | 도메인 점검(서버 렌더 입력창·예시 링크) → 같은 자리에서 등급·항목 체크리스트·지금 할 일 1개·수정 파일 → 근거 한 줄 → 더 보기 링크 |
| `/categories` | 카테고리별 열림 점수, 브랜드 검색 |
| `/category/[key]` | 순위 × 준비도 표 (ItemList JSON-LD) |
| `/brand/[slug]` | 크롤러별 상태, 고칠 곳, 카테고리 순위 |
| `/check?domain=` | 도메인 점검: AI 크롤러 9종 허용·차단 판정, 수정안, 같은 카테고리 비교 |
| `/generate` | robots.txt·llms.txt 생성기(입력은 브라우저 안에서만 처리) |
| `/about` | 출처·점수 계산·한계 |
| `/api/og?domain=` | 공유 카드(PNG), 서버가 다시 점검해 그림 |
| `/crawlers` | 크롤러별 허용·차단 수, 출처 사이트 지도 |
| `/llms.txt`, `/llms-full.txt` | AI용 안내 파일(절대 주소 링크) |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt` | 이 사이트 자체도 AI에게 열려 있음 |

## 선언 vs 실제: AI 봇 시뮬레이션 요청

> Google-Extended 는 별도 크롤러가 아니라 robots.txt 토큰이고 자체 User-Agent 가 없다고 Google 문서가 밝히므로(Google's common crawlers), 응답을 흉내 내 요청할 수 없습니다. 이 앱은 Google-Extended 를 robots.txt **선언만** 확인합니다(실측 대상은 GPTBot·ClaudeBot·OAI-SearchBot·PerplexityBot 4종).

점검할 때 서버는 입력 도메인의 홈페이지(`/`)를 일반 브라우저·GPTBot·ClaudeBot·OAI-SearchBot·PerplexityBot UA 로 1회씩(5회) 요청해 **응답 코드만** 읽고(본문은 버림), 별도로 GPTBot UA 1회(6번째 요청)로 홈 HTML 을 받아 ‘AI 봇이 읽는 글자’를 셉니다(아래 절), robots.txt 선언과 비교합니다(`src/lib/ua-probe.ts`). 모든 UA 끝에 `GenRankCheck-Simulation (+배포주소/about#ua-simulation)` 이 붙는 **시뮬레이션**이며, 입력창에 고지하고 끄는 체크박스(`probe=0`)를 둡니다. 도메인당 분당 3회·전체 분당 30회, 24시간 캐시. robots.txt 판정은 RFC 9309(4xx 접근 가능·5xx 전면 금지·500KiB·최장 일치)를 따르고, llms.txt 는 H1·링크 구조까지 검증합니다. 근거 문헌 17건은 `/about#research`.

## 서버에서 실행되는 곳과 `/api/check`

서버에서 실행되는 곳: `/api/check`, `/api/og`, `/check?domain=`(서버에서 점검 후 렌더), 처음 방문하는 `/brand/[slug]`(요청 때 만들고 24시간 캐시). 나머지는 정적 생성 + ISR 입니다.

`GET /api/check?domain=myshop.co.kr` — 서버리스 함수가 대상 사이트의 `/robots.txt`, `/llms.txt`, `/sitemap.xml` 을 가져와 판정합니다. 같은 도메인을 GenRank API(`/entities/search?domain=` → `/overview`)로도 조회해 순위·인용 출처를 붙이고(키가 없거나 실패하면 저장본으로 대조), 점검 결과는 서버에 저장하지 않고(`Cache-Control: no-store`) 이력은 이 브라우저(localStorage)에만 남습니다. `/check?domain=` 페이지는 같은 점검을 서버에서 실행해 JS 없이도 결과가 첫 HTML 에 들어갑니다. SSRF 방어(`src/lib/safe-fetch.ts`):

- http/https · 포트 80/443 만, 계정 정보·IP 리터럴·`localhost`/`.internal` 등 거부
- DNS 해석 결과의 **모든 IP** 를 검사(사설·루프백·링크로컬·CGNAT·IPv6 ULA·IPv4-mapped 차단)하고, 검사한 IP 로만 연결(연결 시점 lookup 고정 → DNS rebinding 방지)
- 리다이렉트 최대 3회, 매 홉 재검사 · 타임아웃 8초 · 응답 512KB 제한
- 총 시간 상한 10초(리다이렉트·본문 읽기 포함, 소켓 무활동 8초) — 본문을 아주 천천히 보내는 서버도 끊김
- IPv6 는 16바이트로 파싱해 판정(압축·비압축·IPv4 꼬리·매핑·NAT64·6to4·Teredo·site-local 모두 차단)
- 분당 호출 제한: 도메인당 5회, IP당 10회. **한계:** 서버리스 인스턴스 메모리 기반이라 동시 확장·콜드스타트마다 초기화되는 베스트에포트입니다. 외부 서비스(Redis 등)에 의존하지 않기 위한 선택이며, 운영 시에는 **Vercel Firewall → Rate Limiting 규칙**(예: Path `/api/check`·`/api/og`, IP당 분당 10회, 초과 시 429)을 함께 켜 주세요. 코드 변경 없이 적용됩니다.

## 검색 노출 메모

- 브랜드 3개 미만인 카테고리는 얇은 페이지라 `noindex` + sitemap 제외(`src/lib/data.ts` `THIN_MIN`).
- `/api/*` 는 robots.txt 대신 `X-Robots-Tag: noindex` 로 색인에서 제외합니다(AI 크롤러 규칙을 깨끗하게 유지).
- FAQ 화면 문구와 `FAQPage` JSON-LD 는 같은 데이터(`src/components/Faq.tsx`)에서 만듭니다. 수치는 모두 `dataset.json`·`stats.json` 에서만 읽습니다.

## 보안 헤더

`next.config.mjs` 의 `headers()` 가 모든 응답에 Content-Security-Policy(`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'` …), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy` 를 붙입니다. 정적 페이지의 인라인 하이드레이션 스크립트 때문에 `script-src` 에는 `'unsafe-inline'` 이 남습니다(nonce 는 모든 페이지를 요청 시 렌더링해야 해 쓰지 않음). `test:meta` 가 헤더를 검사합니다.

## 테스트와 CI

페이지별 메타(title·description·canonical·og:image 가 각각 고유한지)는 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:meta` 로 확인하며 CI 에도 들어 있습니다.

`npm test` 는 Node 내장 테스트 러너로 `src/lib/__tests__/*.test.ts`(준비도 점수·robots 파서·생성기 주입 방지·SSRF IP/도메인 판정) 130건(준비도·robots 파서·생성기 주입 방지·SSRF 판정·로컬 서버 기반 리다이렉트/크기/시간 상한·레이트리밋·통계 헬퍼)을 실행합니다. `.github/workflows/ci.yml` 이 push·PR마다 `npm ci → typecheck → test → build` 를 돌립니다. `.github/workflows/refresh.yml` 은 주 1회(월요일 12:00 KST)·수동으로 수집→분석을 돌려 `data/derived` 를 **아티팩트로만** 올립니다(API 키는 저장소 secrets `GENRANK_API_KEY`, 데이터 자동 커밋 없음). 수동으로 갱신할 때는 위 “데이터 갱신” 절차를 주 1회(GenRank 갱신은 일요일 KST 시작) 따르세요. 이 사이트 자신도 빌드 때 같은 점검 로직으로 스스로를 점검해 푸터·`/about#self` 에 결과를 표시합니다.

## 재방문·공유 (`/check`)

- 결과 링크 공유(`/check?domain=…`, 공유 카드 OG 포함, `noindex`) — 이 때문에 `/check` 는 요청 시 렌더링됩니다.
- 점검 이력은 **브라우저 localStorage에만** 저장하고, 다시 점검하면 "지난번 대비 변화"(점수·크롤러 상태·llms.txt·sitemap)를 보여 줍니다.
- 한 달 뒤 재점검 일정(.ics) 다운로드.

## 배지와 판정 한 줄

- **열람 허가 배지** `GET /api/badge?domain=example.com`: 점검 등급(열람 허가·조건부 허가·열람 불허)과 점수를 SVG 로 그립니다. AI 봇 흉내 요청 없이 robots.txt·llms.txt·sitemap 만 다시 읽고(SSRF 방어 `safeGet` 재사용, 도메인당 분당 5회·IP당 30회, 6시간 캐시), 서버가 봇을 거절하는지는 반영하지 않습니다. 결과 화면의 ‘배지 붙이기’에서 HTML·마크다운을 복사합니다. 테스트 `src/lib/__tests__/badge.test.ts`.
- **허가증 맨 위 판정 한 줄** (`src/lib/headline.ts`): 홈 차단 여부에 GenRank 인용 건수(실시간 4주, 없으면 저장한 인용 상위 목록)를 나란히 놓습니다. 상관 관찰일 뿐이며 인과를 말하지 않습니다. 점수 계산은 바뀌지 않습니다.
- **지난번 점수 변화:** 홈 입력창 아래에 이 브라우저에 저장된 기록의 ‘이전 → 이번’ 점수를 보여 줍니다.

## 점수와 출처 표기

- 준비도 0~100점은 GenRank가 아니라 **이 앱이 계산한 파생 지표**입니다(`src/lib/readiness.ts`, `/about` 에 공식 공개).
- 모든 데이터 블록 아래에 `Source: GenRank.com`, 측정 주, GenRank 페이지 링크를 표시합니다. 링크 경로 패턴은 `src/lib/genrank.ts` 한 곳에서 관리합니다.
- 순위 상관은 인과가 아니며, 특정 브랜드를 보증하지 않습니다.

## 사용한 AI 도구

Claude (Claude Code) 를 이용해 코드를 작성했습니다.

## 라이선스·출처·문의

- 코드: MIT ([LICENSE](LICENSE)). 데이터(순위·사이트 읽기)는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. 화면의 모든 수치에 `Source: GenRank.com` 을 표기합니다.
- 사용한 AI 도구: Claude (Claude Code) 로 코드를 작성하고 검토했습니다.
- 문의·오류 제보: 저장소 Issues.
