# AI에게 읽히는 사이트인가

배포 전날, 쇼핑몰이나 블로그 운영자가 “AI 검색에 내 사이트가 읽히는지” 1분 만에 확인하고 고칠 robots.txt와 llms.txt를 바로 복사해 가는 도구입니다.

- 배포: https://ai-readable-site-check.vercel.app
- 배포본 자체 점검은 [100점](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app)입니다. 2026-12-22에 확인했을 때 AI 크롤러 9종이 모두 허용이었고 robots.txt, sitemap, llms.txt, https도 모두 확인됐습니다.
- 자체 배지: [![AI 열람 허가 배지](https://ai-readable-site-check.vercel.app/api/badge?domain=ai-readable-site-check.vercel.app)](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app)
- 저장소: https://github.com/kevinsu92/ai-readable-site-check

## 무엇인지

[GenRank.com](https://www.genrank.com)의 AI 추천 순위 옆에 각 브랜드 사이트가 AI 크롤러를 맞을 준비가 됐는지를 나란히 보여 주는 앱입니다. 준비도는 GenRank가 읽은 사이트 정보(`entity.site.reading`)에 담긴 robots.txt, 크롤러별 허용 여부, sitemap, llms.txt, https로 계산합니다. 내 사이트를 점검하면 `robots.txt`와 `llms.txt`도 만들어 줍니다.

Next.js(App Router)와 TypeScript로 만들었고 대부분의 페이지는 정적 생성과 ISR로 제공합니다. 도메인 점검(`/check?domain=`), `/api/check`, `/api/og`, 그리고 처음 열리는 브랜드 페이지만 요청할 때 서버에서 실행됩니다.

순위와 측정 주, 인용 출처는 서버 코드(`src/lib/genrank-api.ts`)가 GenRank API에서 6~24시간마다 다시 읽습니다. 호출이 실패하면 `data/derived`에 저장해 둔 값을 쓰고, 화면에는 어느 쪽인지 표시합니다. 키는 서버에서만 쓰기 때문에 브라우저로 나가지 않으며, 키가 없어도 저장본으로 앱이 돌아갑니다.

점검 결과의 '지금 할 일' 카드에서는 수정안을 그 자리에서 가져갈 수 있습니다. robots.txt를 복사하거나 내려받고, 코딩 도구에 붙여 넣을 프롬프트도 복사합니다. llms.txt도 같은 화면에 있습니다.

## 실행

```bash
npm ci          # package-lock.json 기준 설치
npm run dev        # http://localhost:3000
npm run build && npm start   # 빌드 결과 확인, 키가 없으면 저장본으로 동작
npm run typecheck
npm test           # 단위 테스트 (node:test, 추가 의존성 없음, Node 22.18 이상)
```

canonical, sitemap, OG, llms.txt에 쓰는 주소는 `NEXT_PUBLIC_SITE_URL`을 먼저 보고, 없으면 Vercel이 주는 `VERCEL_PROJECT_PRODUCTION_URL`과 `VERCEL_URL`을 차례로 확인합니다. 모두 없으면 `http://localhost:3000`입니다. Vercel에서는 자동으로 잡히지만 커스텀 도메인을 쓴다면 `NEXT_PUBLIC_SITE_URL=https://내도메인`을 설정하세요. 공개돼도 괜찮은 값입니다. 아무것도 없을 때 로컬 빌드는 경고만 내지만, Vercel과 CI 빌드는 localhost 주소가 박히지 않도록 실패하게 했습니다.

배포한 뒤에는 `curl -s https://내도메인/sitemap.xml | head`로 도메인이 맞는지 보고, `/robots.txt`에 AI 크롤러 허용 규칙이 있는지 확인하세요.

## 쓴 GenRank API 경로

아래는 서버 코드(`src/lib/genrank-api.ts`)가 실제로 부르는 경로입니다.

| 경로 | 용도 | 호출하는 곳 |
|---|---|---|
| `/categories/{key}/rankings` | 카테고리 순위와 측정 주 | `category/[key]/page.tsx` |
| `/runs` | 최신 완료 측정 주를 확인해 새 주가 나오면 안내 | `app/page.tsx` |
| `/entities/{id}/overview` | 브랜드 순위, 사이트 읽기, 인용 출처, 함께 언급, 4주 추세 | `brand/[slug]/page.tsx` |
| `/entities/search?domain=` | 입력한 도메인이 GenRank 브랜드인지와 AI 답변 인용 횟수 (이어서 `overview`) | `api/check/route.ts` |
| `/categories/{key}/citations`, `/sources` | 인용 출처 집계 | `scripts/sources.mjs` |

화면에 맞게 바꾸는 코드는 `src/lib/live.ts`이고, 위 표의 파일 경로는 `src/app/`이 기준입니다.

갱신 주기는 다음과 같습니다.

- 카테고리 순위와 `/runs`는 ISR 6시간
- 브랜드 `overview`는 첫 방문 뒤 24시간
- 도메인 검색(`/api/check`)은 도메인당 24시간 메모리 캐시
- 인용 출처 집계 스크립트는 주 1회

키는 서버 환경변수 `GENRANK_API_KEY`에서만 읽고 브라우저 번들이나 로그, 응답에 넣지 않습니다. 모든 요청에는 `Authorization: Bearer`와 `language=ko`를 붙이며 8초 제한과 ETag/304, 429의 `Retry-After`를 처리합니다. 남은 쿼터(`X-Quota-Remaining`)가 기준 아래로 내려가면 호출을 멈추고 저장본을 씁니다. 기준은 기본 150이고 일 한도가 작은 키는 15%입니다. 인스턴스마다 분당 20회로도 제한합니다.

키가 없거나 호출이 실패한 화면에는 각 표 아래에 `GenRank.com에서 읽음`과 측정 주, 또는 `저장해 둔 값`과 이유가 표시됩니다. 로컬에서 모의 서버로 시험할 때는 `GENRANK_API_BASE=http://127.0.0.1:포트/api/v2`를 쓸 수 있는데, 공식 주소와 로컬 주소만 받습니다. 빌드할 때는 쿼터를 아끼려고 순위와 runs만 약 20번 읽고, 브랜드 overview와 도메인 검색은 첫 방문 때 읽습니다.

## 점검 결과에서 이어서 하는 일

점검 결과에는 '지금 할 일' 카드가 있고 버튼 세 개로 바로 이어서 작업합니다. 카드와 버튼은 `/check?domain=` 페이지의 첫 HTML에 서버가 그려 넣으며 `test:meta`가 이를 검사합니다. 복사와 다운로드 동작에는 JavaScript가 필요합니다. 화면은 [390px 캡처](docs/screens/todo-390.png)에서 볼 수 있습니다.

| 버튼 | 하는 일 | 코드 |
|---|---|---|
| robots.txt 복사 (또는 llms.txt 복사) | 고친 파일 전문을 클립보드에 담습니다. | `src/components/CheckClient.tsx`의 `copyFile` |
| 다운로드 | 같은 내용을 파일로 저장합니다. | `src/components/CheckClient.tsx`의 `saveFile` |
| 코딩 도구용 프롬프트 복사 | 점검 요약과 고칠 파일을 담은 지시문을 만듭니다. | `src/lib/guide.ts`의 `buildAgentPrompt` |

파일 내용은 `src/lib/generate.ts`와 `src/lib/llms-draft.ts`가 만듭니다. 이전에 점검한 사이트가 새 GenRank 측정보다 오래됐으면 홈 입력창 아래에 다시 점검 버튼이 나옵니다([캡처](docs/screens/newweek-390.png), `src/components/Revisit.tsx`).

## 빈 결과는 이렇게 처리합니다

| 상황 | 화면에 나오는 것 | 코드 |
|---|---|---|
| GenRank 순위에 없는 도메인 | 순위가 없다고 알리고 점검 결과는 그대로 보여 줍니다. | `src/components/CheckClient.tsx`의 `CertRank` |
| 인용 기록 0건 | "인용 기록이 없어요"라고 하며 조회에 실패한 경우는 "확인하지 못했어요"로 구분합니다. | `src/lib/headline.ts` |
| 브랜드의 인용 출처 0건 | 0건이라고 알리고 GenRank 원문 링크를 둡니다. | `src/app/brand/[slug]/page.tsx` |
| 카테고리의 순위 표본 0곳 | 이유를 알리고 GenRank 순위 원문과 다른 카테고리로 안내합니다. | `src/app/category/[key]/page.tsx` |
| 검색이나 필터 결과 0곳 | 검색어를 줄이거나 필터를 풀라고 안내합니다. | `src/components/CategoryList.tsx`, `CitedList.tsx` |
| 비교할 표본이 3곳 미만 | 평균을 내지 않고 이유와 다음에 할 일을 보여 줍니다. | `src/components/CheckClient.tsx` |
| 차트 표본이 5곳 미만 | 차트를 그리지 않는다고 알립니다. | `src/components/RankReadyChart.tsx` |

## GenRank 원문 링크는 어디에 있나

숫자나 행 바로 옆에 해당 GenRank 페이지 링크를 서버가 만든 HTML에 직접 넣었습니다. 링크 글자는 "원문: GenRank.com 쇼핑 앱 순위" 같은 모양입니다.

| 화면 | 링크 위치 | 대상 |
|---|---|---|
| 홈 | 근거 한 줄 아래의 "원문 보기" 5개 | `/ko-kr/c/{key}` 4곳과 `/ko-kr/sources` |
| `/check` | 요약의 GenRank 순위와 인용 줄, 비교표 아래, GenRank 정보 블록 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/categories` | 카테고리 타일마다 | `/ko-kr/c/{key}` |
| `/category/[key]` | 브랜드 행마다, 그리고 표 아래 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/brand/[slug]` | 읽기 결과와 카테고리 순위 블록 아래 | `/ko-kr/e/{slug}` |
| `/crawlers` | 인용 출처 행마다, 그리고 표 아래 | `/ko-kr/e/{slug}`, `/ko-kr/sources` |

화면에서 실제로 열리는 주소의 예입니다. 홈을 열면 첫 HTML에 이 링크들이 그대로 들어 있습니다.

- https://www.genrank.com/ko-kr/c/products-fashion-accessories
- https://www.genrank.com/ko-kr/c/products-fashion-bags
- https://www.genrank.com/ko-kr/c/services-professional-it
- https://www.genrank.com/ko-kr/sources

## 흔한 AI 디자인을 피한 점

디자인 값은 모두 `src/app/globals.css`의 `:root`에 있습니다. 색은 `--paper #F6F2EA`, `--ink #1B1A17`, `--stamp #B42318`이고 상태색은 `--ok #1F6B4A`와 `--warn #8A5A00`, 링크색은 `--info #1F4E79`입니다. 여백은 `--s1`부터 `--s6`까지 4, 8, 16, 24, 40, 64px이며 누르는 영역은 `--hit 44px`입니다. 글꼴은 Pretendard이고 제목 `clamp(28px,7vw,40px)`, 본문 16px, 보조 13.5px의 세 단계를 씁니다. 정보 순서는 홈에서 사실 한 줄 다음에 입력창이 오고, 결과에서 판정, 점검표, 지금 할 일 순입니다.

| 피한 것 | 이 앱의 선택 | 확인할 곳 |
|---|---|---|
| 보라와 파랑 그라데이션 배경 | 종이색 바탕에 검정 잉크와 붉은 도장색 하나만 썼습니다. 그라데이션은 로딩 자리표시와 선택 상자 화살표에만 있습니다. | `docs/screens/home-390.png` |
| 이모지 아이콘 | 그림 이모지를 하나도 쓰지 않았습니다. 상태는 열림, 주의, 막힘이라는 글자와 ○ ✕ 도장 모양으로 보여 줍니다. | `docs/screens/result-390.png` |
| 왼쪽에 색 띠가 붙은 카드 | 결과는 카드 대신 가는 실선으로 나눈 목록이고 "지금 할 일" 한 칸만 강조합니다. | 같은 화면 |
| 똑같은 카드 격자 | 순위는 번호가 붙은 목록으로, 비교는 표로 만들었습니다. 타일은 카테고리 목록에만 씁니다. | `docs/screens/compare-390.png` |
| 유리 효과와 큰 그림자 | `backdrop-filter`가 없고 그림자는 입력 포커스 링에만 있습니다. | `src/app/globals.css` |

## 핵심 발견과 화면

> AI가 가장 많이 인용하는 국내 사이트 100곳 가운데 robots.txt를 확인한 곳은 92곳입니다. 그중 34곳(37%, 95% 신뢰구간 28~47%)이 GPTBot, ClaudeBot, Google-Extended, PerplexityBot 중 하나 이상을 robots.txt로 막았습니다. 인용 횟수로 가중하면 56%이고, 네이버 계열을 빼면 32%입니다. 순위는 2026-12-20 주 집계이고 2026-12-22에 직접 확인했습니다. 출처는 [GenRank.com](https://www.genrank.com)입니다.

이 수치는 `data/FINDINGS.md`와 `data/derived/stats.json`을 기준으로 하며 빌드할 때 화면에 다시 만들어집니다.

| 홈에서 주소를 넣는 화면 | 이 사이트를 점검한 열람 허가증 | 크롤러마다 허용하고 막는 비율 |
|:---:|:---:|:---:|
| <img src="public/screenshots/home-390.png" width="250" alt="휴대폰 홈 화면. 인용 상위 92곳 중 34곳이 AI 크롤러를 막았다는 문장 아래에 도메인 입력창이 있다"> | <img src="public/screenshots/check-390.png" width="250" alt="이 사이트를 점검한 결과. 열람 허가 100점 허가증 아래로 항목별 점검 결과와 배지 코드가 이어진다"> | <img src="public/screenshots/crawlers-390.png" width="250" alt="GPTBot과 ClaudeBot 같은 AI 크롤러별로 허용한 곳과 막은 곳을 센 목록"> |

| robots.txt와 llms.txt 만들기 | 카테고리별 AI 추천 순위와 사이트 준비도 |
|:---:|:---:|
| <img src="public/screenshots/generate-390.png" width="250" alt="사이트 정보를 적고 허용할 AI 크롤러를 고르는 파일 만들기 화면"> | <img src="public/screenshots/category-390.png" width="250" alt="핸드백 및 지갑 카테고리에서 AI 추천 순위와 열림 표시 수를 점으로 그린 그림"> |

위 그림은 2026-12-23에 배포 주소를 휴대폰 폭 390px로 열어 Playwright로 찍었습니다.

써 보는 순서는 홈 한 곳에서 끝납니다. 도메인을 입력하거나 “당근 점검 결과 보기” 버튼을 누르면 점수와 AI 크롤러 9종 판정이 나옵니다. GenRank 브랜드라면 같은 카테고리의 AI 추천 상위 10곳과 준비도를 비교해 주고, 이어서 robots.txt와 llms.txt 수정안을 복사할 수 있습니다. 결과는 공유 카드가 붙은 링크로 보낼 수 있고, 지난번 대비 변화를 확인하거나 한 달 뒤 재점검 일정(`.ics`)을 받을 수도 있습니다.

주요 요소에는 `data-testid`를 붙였습니다(`domain-input`, `example-domain`, `check-submit`, `check-result`, `compare-card`, `copy-robots-txt`, `share-link`).

## 화면 증거

결과 화면의 주인공은 점수가 아니라 열람 허가증 한 장입니다. 허가증에는 GenRank 측정 주와 점검 시각, 도메인, 등급명과 도장, robots와 sitemap, llms.txt의 도장 3칸, 그리고 원문 링크가 달린 GenRank 순위가 담깁니다. 등급명은 기존 3단계 점수 라벨의 이름만 바꾼 것입니다. 90점 이상이면 열람 허가, 60점 이상이면 조건부 허가, 그 아래는 열람 불허이고 점수가 없으면 심사 보류입니다. 보는 환경이 라이트인지 다크인지 알 수 없어서 둘 다 같은 증서로 그렸고, 아래 그림은 `prefers-color-scheme`을 흉내 내 찍었습니다.

| 열람 허가증 390px 라이트 | 열람 허가증 390px 다크 |
|---|---|
| <img src="docs/screens/cert-390-light.png" width="300" alt="열람 허가증 390px 라이트"> | <img src="docs/screens/cert-390-dark.png" width="300" alt="열람 허가증 390px 다크"> |

| 홈 390px 라이트 | 홈 390px 다크 |
|---|---|
| <img src="docs/screens/home-390-light.png" width="300" alt="홈 390px 라이트"> | <img src="docs/screens/home-390-dark.png" width="300" alt="홈 390px 다크"> |

320, 390, 768, 1280px 폭에서 라이트와 다크를 각각 찍은 그림은 `docs/screens/cert-{320,390,768,1280}-{light,dark}.png`와 `home-{320,390,768,1280}-{light,dark}.png`에 있습니다. 16개 조합 모두 가로 넘침이 0px였고, 캡처와 측정은 `scripts/design-shots.mjs`가 함께 합니다.

허가증 아래쪽의 집계 한 줄은 `data/derived/ua-probe.json`의 인용 상위 100곳 값을 그대로 씁니다. 판정할 수 있었던 87곳 중 17곳(19.5%)이며 사이트 이름은 밝히지 않습니다.

## 모바일 화면 (390px)

실제 서버(`npm run build && npm run start`)를 390px 폭의 터치 기기 설정과 2배 해상도로 찍었습니다. GenRank API 키 없이 찍었기 때문에 결과 카드에는 "저장해 둔 값"이라고 표시됩니다.

| 홈 (입력창, 예시, 재방문 안내) | 점검 직후 첫 화면 | 점검 결과 전체 | 같은 카테고리 비교 |
|---|---|---|---|
| ![홈 390px](docs/screens/home-390.png) | ![결과 첫 화면 390px](docs/screens/result-firstscreen-390.png) | ![결과 390px](docs/screens/result-390.png) | ![비교 390px](docs/screens/compare-390.png) |

640px 이하의 좁은 화면에서는 점검이 끝나면 점수와 판정이 담긴 결과 도장이 맨 위에 오도록 자동으로 스크롤합니다. `scripts/mobile-shots.mjs`는 이 위치가 위에서 80px 안쪽인지도 검사합니다.

같은 스크립트는 화면을 다시 찍으면서 홈, `/check`, `/categories`, `/crawlers`, `/generate`, `/about`, 카테고리 페이지의 `document.documentElement.scrollWidth - 390`을 잽니다. 1px이라도 넘치면 종료 코드 1로 끝나며, 2026-12-23의 마지막 측정에서는 8개 화면 모두 0px였습니다.

```bash
npm i --no-save playwright-core && npx playwright-core install chromium
npm run build && npm run start -- -p 3000     # 다른 터미널
BASE_URL=http://localhost:3000 node scripts/mobile-shots.mjs
```

기준 폭이나 44px 터치 영역, 화면 순서 같은 반응형 규칙은 [DESIGN.md §8](DESIGN.md)에 있습니다.

## 페이지별 title, description, og:image

배포본과 같은 빌드에서 읽은 값입니다. 모든 페이지에 canonical이 있고, `npm run test:meta`가 title과 description, og:image가 겹치지 않는지 검사합니다.

| 페이지 | title | description 길이 | og:image |
|---|---|---|---|
| `/` | AI에게 읽히는 사이트인가: AI 추천 순위와 크롤러 준비도 | 123자 | `opengraph-image` |
| `/check` | AI 크롤러 차단 확인: 내 사이트의 GPTBot과 ClaudeBot 점검 | 126자 | `opengraph-image` |
| `/generate` | llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기 | 110자 | `opengraph-image` |
| `/crawlers` | AI 크롤러별 허용과 차단 현황, GPTBot과 ClaudeBot 표본 집계 | 120자 | `opengraph-image` |
| `/categories` | 카테고리별 AI 크롤러 열림 점수, 상위권과 하위권 비교 | 89자 | `opengraph-image` |
| `/about` | 방법과 표본, 한계 | 62자 | `opengraph-image` |
| `/category/[key]` | `{카테고리} AI 추천 상위 N곳, AI 크롤러에 열려 있을까` | 약 110자 | 페이지별 `opengraph-image` |
| `/brand/[slug]` | `{브랜드} AI 추천 {카테고리} {순위}위, 사이트는 AI에 열려 있을까` | 약 90자 | 페이지별 `opengraph-image` |

## AI 봇이 보는 내 페이지

점검 결과의 "AI 봇이 보는 내 홈페이지" 칸은 JavaScript를 실행하지 않고 HTML만 읽으면 어떤 글자가 남는지 보여 줍니다. 사람이 보는 화면과 견주어 보라는 뜻이며 코드는 `src/lib/bot-view.ts`에 있습니다.

서버는 GPTBot을 흉내 낸 요청을 한 번 보내 홈페이지 HTML을 받습니다. 요청에는 `GenRankCheck-Simulation` 표시가 붙고, SSRF 방어가 있는 `safeGet`을 거치며, 본문 200KB와 총 6초를 넘지 않습니다. 받은 HTML에서 제목, meta description, h1~h3, 본문 앞 300자, 링크 수, JSON-LD 개수, noscript 글자, 스크립트 비율, 읽히는 글자 수를 뽑고 내용은 저장하지 않습니다. 시뮬레이션을 끄면(`probe=0`) 이 요청도 보내지 않습니다. 공유 카드(`/api/og`)는 링크에 `probe=1`이 있을 때만 요청을 보내고, 없으면 글자 수 줄을 빼고 그립니다.

판정은 단정하지 않고 근거 수치와 함께 의심만 알립니다. 읽히는 글자가 50자보다 적으면 "AI 봇에게 비어 보이는 사이트일 수 있어요"라고 하고, 300자 미만인데 스크립트가 HTML의 절반 이상이거나 5개 이상이면 "JavaScript로만 그린 내용이 많을 수 있어요"라고 합니다. 이 기준은 이 앱이 정한 경험칙이라 외부 연구로 검증된 값은 아닙니다.

Vercel은 2024-12-17 글에서 당시 GPTBot, ClaudeBot, PerplexityBot 등은 JavaScript를 실행하지 않았고 Gemini와 AppleBot은 실행했다고 보고했습니다. 그때의 관측이라 지금은 다를 수 있으며, 이 앱은 봇별 현재 동작을 주장하지 않습니다.

읽히는 글자 수는 지난번 대비 비교와 공유 카드에도 들어갑니다. 추출과 판정, 닫히지 않은 태그나 거대한 입력의 처리 시간, 엔티티는 `src/lib/__tests__/bot-view.test.ts`에서 검사합니다.

## 점검 결과 읽는 법

홈이 막힌 것과 일부 경로만 허용한 것은 구분합니다. robots.txt에 `Disallow: /`가 있는 봇은 홈(/) 차단으로 판정하지만, 같은 그룹에 `Allow: /경로/`가 있으면 "일부 경로만 허용해요"라는 설명과 예시를 덧붙여 전부 막았다고 단정하지 않습니다. 허용 경로가 섞인 당근 robots.txt로 확인했고 `robots-parse.test.ts`와 `report.test.ts`에서 검사합니다.

체크리스트 항목을 펼치면 왜 중요하고 어떻게 고치는지(`src/lib/guide.ts`)와 원 응답을 볼 수 있습니다. 원 응답은 상태 코드, 콘텐츠 유형, 최종 호스트, 본문 앞 300자이며 저장하지 않습니다. 프롬프트 복사 버튼은 점검 요약과 고칠 파일 전문을 담은 지시문을 만들어 주므로 Claude Code나 Cursor 같은 코딩 도구에 붙여 넣으면 됩니다.

홈의 통계 두 줄과 `/crawlers`의 주요 표에는 그 블록으로 바로 가는 링크를 복사하는 공유 버튼이 있습니다. 같은 카테고리에 비교할 표본이 3곳보다 적으면 평균을 내지 않고 비교할 수 있는 곳과 이유, 다음에 할 일을 보여 줍니다.

### 한계 (먼저 읽어 주세요)

표본은 화면에 적힌 그대로입니다. 브랜드를 635곳 조회했고 사이트가 저장된 곳은 165곳, 직접 확인한 곳은 156곳입니다. 인용 상위 100개 도메인 중에서는 92곳의 robots.txt를 확인했습니다. 일부 카테고리의 상위권만 본 것이라 대형 공식 사이트로 쏠려 있고 신뢰구간이 넓습니다. llms.txt 보유율은 직접 확인한 브랜드 사이트 기준인 45%(71/156곳) 하나만 대표값으로 씁니다. 41%와 47%는 순위 구간별 값입니다.

상관은 인과가 아니며, robots.txt 차단이 학습이나 검색 이용의 허용 여부 또는 법적 효력을 뜻하지도 않습니다. 0~100점인 준비도 점수는 이 앱이 계산한 파생 지표이지 GenRank.com의 점수가 아닙니다. 자세한 내용은 `/about`에 있습니다.

### 배포 후 체크리스트

1. Vercel 기본 도메인에서는 `NEXT_PUBLIC_SITE_URL`이 없어도 `VERCEL_PROJECT_PRODUCTION_URL`을 대신 씁니다. 현재 배포도 이 방식입니다. 커스텀 도메인일 때만 `NEXT_PUBLIC_SITE_URL=https://내도메인`을 설정하세요. 둘 다 없으면 Vercel과 CI 빌드가 실패합니다.
2. `curl -s https://ai-readable-site-check.vercel.app/sitemap.xml | head`로 도메인이 맞는지 확인합니다. 내 배포라면 내 도메인을 넣으세요.
3. `https://내도메인/robots.txt`에 AI 크롤러 허용 규칙이 있는지, `/llms.txt`에 절대 주소 링크가 있는지 봅니다.
4. 푸터의 “이 사이트의 AI 준비도”가 100점(https)인지 확인합니다.
5. `/check?domain=내도메인`으로 자기 점검을 하고 공유 카드 미리보기를 확인합니다. 배포본은 100점입니다.

## 데이터 갱신

갱신은 두 층으로 나뉩니다.

화면 수치는 자동으로 바뀝니다. 배포된 서버가 ISR 주기마다 GenRank API를 다시 읽는데, 순위와 runs는 6시간이고 브랜드 overview는 24시간입니다(`src/lib/genrank-api.ts`의 `REVALIDATE`). 그래서 새 주 측정이 나오면 늦어도 6시간 안에 카테고리 순위와 측정 주가 바뀝니다. `vercel.json`은 필요 없지만 Vercel 환경변수에 `GENRANK_API_KEY`를 넣어야 활성화되며, 없으면 저장본으로 동작합니다.

인용 출처의 차단 비율 같은 분석 통계는 수집하고 직접 확인해야 합니다. `.github/workflows/refresh.yml`이 매주 월요일 12:00 KST에, 또는 수동으로 수집과 분석을 돌려 아티팩트로 올립니다. 검토한 뒤 `data/derived`를 갱신해 커밋하세요.

키가 있으면 손으로도 할 수 있습니다.

1. https://www.genrank.com/api-key 에서 본인 키(`grk_…`)를 무료로 발급합니다.
2. `.env`에 `GENRANK_API_KEY=grk_...`를 적습니다. `.env`는 `.gitignore`에 있으니 커밋하지 마세요.
3. `node scripts/collect.mjs`로 `data/raw/**`를 모은 다음 `scripts/sources.mjs`, `scripts/probe.mjs`, `scripts/analyze.mjs`를 차례로 실행합니다.
4. `data/derived/dataset.json`과 `stats.json`이 갱신되면 `npm run build` 후 배포합니다.

### `data/derived/dataset.json` 계약

`src/lib/types.ts`의 `Dataset`을 참고하세요.

| 필드 | 내용 |
|---|---|
| `meta` | `week_start`, `methodology_version`, `language`, `generated_at`, `reading_measured`(월), `sample`(실데이터면 false) |
| `categories[]` | `key`, `name`, `total`, `rankings[]`(`id`, `rank`, `score`, `previous_rank`) |
| `brands[]` | `id`, `slug`, `name`, `host`, `reading`(robots, crawlers, sitemap, llms_txt, https 또는 null), `categories[]` |
| `findings[]` | 홈에 보여 줄 핵심 발견 (`label`, `value`, `detail`) |

## 수집 스크립트가 쓰는 GenRank API 경로

`scripts/`의 수집 스크립트는 분석용 표본을 만들려고 아래 경로를 따로 부릅니다. 화면을 그리는 서버 호출은 위의 “쓴 GenRank API 경로”에 있습니다.

| 경로 | 용도 |
|---|---|
| `/categories` | 카테고리 목록 |
| `/categories/{key}/rankings` | 주간 순위와 전주 순위 |
| `/entities/{id}/overview` | 브랜드 종합과 `entity.site.reading` |
| `/sources`, `/categories/{key}/citations` | 인용 출처 도메인 |

모든 요청은 `Authorization: Bearer`와 `language=ko`를 쓰고, 한도에 맞춰 응답을 파일로 캐시합니다. 문서는 https://www.genrank.com/api/v2/docs.md 에 있습니다.

## 화면과 URL

| URL | 내용 |
|---|---|
| `/` | 입력창과 예시 링크로 도메인을 점검하면 같은 자리에 등급, 체크리스트, 지금 할 일 하나, 수정 파일이 나옵니다. |
| `/categories` | 카테고리별 열림 점수와 브랜드 검색 |
| `/category/[key]` | 순위와 준비도 표 (ItemList JSON-LD) |
| `/brand/[slug]` | 크롤러별 상태, 고칠 곳, 카테고리 순위 |
| `/check?domain=` | AI 크롤러 9종 허용 여부, 수정안, 같은 카테고리 비교 |
| `/generate` | robots.txt와 llms.txt 생성기. 입력은 브라우저 안에서만 처리합니다. |
| `/about` | 출처, 점수 계산, 한계 |
| `/api/og?domain=` | 서버가 다시 점검해 그리는 공유 카드(PNG) |
| `/crawlers` | 크롤러별 허용과 차단 수, 출처 사이트 지도 |
| `/llms.txt`, `/llms-full.txt` | 절대 주소 링크를 담은 AI용 안내 파일 |
| `/sitemap.xml`, `/robots.txt` | 이 사이트도 AI에게 열려 있습니다. |

## 선언과 실제 응답 비교

점검할 때 서버는 입력한 도메인의 홈페이지(`/`)를 일반 브라우저와 GPTBot, ClaudeBot, OAI-SearchBot, PerplexityBot의 UA로 한 번씩 요청해 응답 코드만 읽고 본문은 버립니다. 별도로 GPTBot UA로 여섯 번째 요청을 보내 홈 HTML을 받고 AI 봇이 읽는 글자를 셉니다. 그다음 결과를 robots.txt 선언과 비교합니다(`src/lib/ua-probe.ts`).

이 요청은 모두 시뮬레이션입니다. UA 끝에 `GenRankCheck-Simulation (+배포주소/about#ua-simulation)`을 붙이고, 입력창에 그 사실을 알리며 끌 수 있는 체크박스(`probe=0`)를 둡니다. 도메인당 분당 3회, 전체 분당 30회로 제한하고 24시간 캐시합니다.

Google-Extended는 별도 크롤러가 아니라 robots.txt 토큰이며 자체 User-Agent가 없다고 Google 문서(Google's common crawlers)가 밝히고 있습니다. 그래서 흉내 낼 수 없어 선언만 확인하고, 실측은 위의 네 봇만 합니다.

robots.txt 판정은 RFC 9309를 따릅니다. 4xx면 접근 가능, 5xx면 전면 금지로 보고 500KiB까지 읽으며 가장 긴 규칙을 우선합니다. llms.txt는 H1과 링크 구조까지 검증합니다. 근거 문헌 17건은 `/about#research`에 있습니다.

## 서버에서 실행되는 곳과 `/api/check`

`/api/check`, `/api/og`, `/check?domain=`, 그리고 처음 방문하는 `/brand/[slug]`가 서버에서 실행됩니다. 브랜드 페이지는 요청 때 만들어 24시간 캐시하고, 나머지는 정적 생성과 ISR입니다.

`GET /api/check?domain=myshop.co.kr`은 대상 사이트의 `/robots.txt`, `/llms.txt`, `/sitemap.xml`을 가져와 판정합니다. 같은 도메인을 GenRank API(`/entities/search?domain=`, 이어서 `/overview`)로도 조회해 순위와 인용 출처를 붙이며, 키가 없거나 실패하면 저장본과 대조합니다. 점검 결과는 서버에 저장하지 않고(`Cache-Control: no-store`) 이력은 브라우저의 localStorage에만 남습니다. `/check?domain=` 페이지는 같은 점검을 서버에서 실행하므로 JavaScript 없이도 첫 HTML에 결과가 들어 있습니다.

SSRF 방어(`src/lib/safe-fetch.ts`)는 다음과 같습니다.

- http와 https의 80, 443 포트만 받고 계정 정보, IP 리터럴, `localhost`, `.internal` 등은 거부합니다.
- DNS 해석 결과의 모든 IP를 검사해 사설, 루프백, 링크로컬, CGNAT, IPv6 ULA, IPv4-mapped 주소를 막습니다. 연결도 검사한 IP로만 하기 때문에 DNS rebinding이 통하지 않습니다.
- 리다이렉트는 최대 3번이며 매번 다시 검사합니다. 타임아웃은 8초이고 응답은 512KB까지 읽습니다.
- 리다이렉트와 본문 읽기를 합쳐 10초를 넘길 수 없어서 본문을 아주 천천히 보내는 서버도 끊깁니다.
- IPv6는 16바이트로 파싱해 판정하므로 압축 표기, IPv4 꼬리, 매핑, NAT64, 6to4, Teredo, site-local 주소도 모두 막습니다.
- 분당 호출은 도메인당 5회, IP당 10회로 제한합니다.

호출 제한은 서버리스 인스턴스의 메모리를 쓰는 방식이라 동시 확장이나 콜드 스타트 때마다 초기화됩니다. Redis 같은 외부 서비스에 기대지 않으려고 고른 방식이므로, 운영할 때는 Vercel Firewall의 Rate Limiting 규칙도 함께 켜 주세요. 예를 들어 `/api/check`와 `/api/og`를 IP당 분당 10회로 두고 넘으면 429를 주면 되며 코드는 바꾸지 않아도 됩니다.

## 검색 노출 메모

브랜드가 3개 미만인 카테고리는 얇은 페이지라서 `noindex`를 달고 sitemap에서 뺍니다(`src/lib/data.ts`의 `THIN_MIN`). `/api/*`는 AI 크롤러 규칙을 깨끗하게 두려고 robots.txt 대신 `X-Robots-Tag: noindex`로 색인에서 제외합니다. FAQ의 화면 문구와 `FAQPage` JSON-LD는 같은 데이터(`src/components/Faq.tsx`)로 만들고, 수치는 `dataset.json`과 `stats.json`에서만 읽습니다.

## 보안 헤더

`next.config.mjs`의 `headers()`가 모든 응답에 Content-Security-Policy와 `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`를 붙입니다. CSP에는 `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'` 등이 들어 있습니다. 정적 페이지의 인라인 하이드레이션 스크립트 때문에 `script-src`에는 `'unsafe-inline'`이 남아 있습니다. nonce를 쓰면 모든 페이지를 요청 때 렌더링해야 해서 쓰지 않았습니다. 헤더는 `test:meta`가 검사합니다.

## 테스트와 CI

페이지별 title, description, canonical, og:image가 서로 다른지는 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:meta`로 확인하며 CI에도 들어 있습니다.

`npm test`는 Node 내장 테스트 러너로 `src/lib/__tests__/*.test.ts` 145건을 실행합니다. 준비도 점수, robots 파서, 생성기 주입 방지, SSRF의 IP와 도메인 판정, 로컬 서버를 띄워 보는 리다이렉트와 크기 및 시간 상한, 호출 제한, 통계 함수 등을 검사합니다. `.github/workflows/ci.yml`은 push와 PR마다 `npm ci`, typecheck, test, build를 차례로 돌립니다.

`.github/workflows/refresh.yml`은 매주 월요일 12:00 KST에, 또는 수동으로 수집과 분석을 돌려 `data/derived`를 아티팩트로만 올립니다. API 키는 저장소 secrets의 `GENRANK_API_KEY`를 쓰고 데이터는 자동으로 커밋하지 않습니다. 손으로 갱신할 때는 위의 “데이터 갱신” 절차를 따르면 되며, GenRank 갱신이 일요일 KST에 시작하니 주 1회면 충분합니다. 이 사이트도 빌드할 때 같은 점검 로직으로 자신을 점검해 푸터와 `/about#self`에 결과를 보여 줍니다.

## 재방문과 공유

결과는 `/check?domain=…` 링크로 공유할 수 있고 공유 카드가 함께 붙습니다. 이 페이지는 `noindex`이며 요청할 때 렌더링됩니다. 점검 이력은 브라우저의 localStorage에만 저장하고, 다시 점검하면 점수와 크롤러 상태, llms.txt, sitemap이 지난번과 어떻게 달라졌는지 보여 줍니다. 한 달 뒤 재점검 일정은 `.ics` 파일로 받을 수 있습니다.

## 배지와 판정 한 줄

열람 허가 배지는 `GET /api/badge?domain=example.com`이 그리는 SVG이며 등급(열람 허가, 조건부 허가, 열람 불허)과 점수를 담습니다. robots.txt, llms.txt, sitemap만 다시 읽고 AI 봇 흉내 요청은 보내지 않기 때문에, 서버가 봇을 거절하는지는 배지에 반영되지 않습니다. SSRF 방어는 `safeGet`을 그대로 쓰고 도메인당 분당 5회, IP당 30회로 제한하며 6시간 캐시합니다. HTML이나 마크다운 코드는 결과 화면의 ‘배지 붙이기’에서 복사합니다. 테스트는 `src/lib/__tests__/badge.test.ts`에 있습니다.

허가증 맨 위의 판정 한 줄(`src/lib/headline.ts`)은 홈 차단 여부 옆에 GenRank 인용 건수를 놓습니다. 실시간 4주 값이 있으면 그것을 쓰고 없으면 저장한 인용 상위 목록의 값을 씁니다. 상관을 관찰한 것일 뿐 인과를 말하지 않으며 점수 계산에는 영향이 없습니다.

홈 입력창 아래에는 이 브라우저에 저장된 기록을 바탕으로 이전 점수와 이번 점수를 보여 줍니다.

## 점수와 출처 표기

준비도 0~100점은 GenRank가 아니라 이 앱이 계산한 파생 지표이며 공식은 `/about`에 공개했습니다(`src/lib/readiness.ts`). 모든 데이터 블록 아래에는 `Source: GenRank.com`과 측정 주, GenRank 페이지 링크를 표시하고, 링크 경로 모양은 `src/lib/genrank.ts` 한 곳에서 관리합니다. 순위와의 상관은 인과가 아니며 특정 브랜드를 보증하지 않습니다.

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. 화면의 모든 수치에는 `Source: GenRank.com`을 표기합니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.
