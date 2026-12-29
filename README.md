# AI에게 읽히는 사이트인가

[![CI](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml)

AI가 답에 각주로 단 글 765쪽을 창 765개짜리 건물로 세웠습니다. 홈페이지가 있는 쇼핑몰과 블로그 운영자가 새 글을 배포하기 전날 들러 주소를 적으면 AI가 각주로 단 내 글의 창만 불이 남습니다. 구글, 네이버, 유튜브, 레딧 글은 건물에서 뺐습니다(Next.js, MIT).

**AI가 자기 검색 봇에게 오지 말라고 적어 둔 글을 답의 각주로 달았습니다.** 2026-12-27 주 답 252개 가운데 12개가 그랬습니다. 읽었다는 뜻은 아닙니다. 12개 중 8개(모두 Claude)는 Claude의 검색 봇을 이름으로 적어 막은 글이 있었고, 4개(모두 GPT)는 모든 봇(`*`)에게 적은 줄에 걸린 주소였습니다. 그 4개에는 상품 화면과 연결 주소처럼 글이 아닌 곳이 있습니다. 데이터 [GenRank.com](https://www.genrank.com)

**[바로 써 보기][app]** (가입 없음): [내 주소 점검][check], [답 검문][gate], [막힌 글 명부][footnotes]

## 실행

Node 22.18 이상이 필요하고 API 키가 없어도 저장본으로 켜집니다.

```bash
git clone https://github.com/kevinsu92/ai-readable-site-check.git
cd ai-readable-site-check
npm ci && npm run dev        # http://localhost:3000
npm run typecheck && npm test
```

## 쓴 GenRank API 경로

기준 주소는 `https://www.genrank.com/api/v2`입니다. 키 `GENRANK_API_KEY`는 서버에서만 읽고 브라우저, 로그, 응답에 넣지 않습니다.

| 경로 | 화면에 쓰는 곳 | 부르는 코드 |
|---|---|---|
| `/runs` | 홈에서 새 측정 주 확인 | `src/lib/live.ts` (`src/app/page.tsx`) |
| `/entities/search?domain=` | 입력한 도메인의 브랜드 찾기 | `src/lib/live.ts` (`/check`, `/api/check`) |
| `/entities/{id}/overview` | 순위, 사이트 읽기, 인용 출처 | `src/lib/live.ts`, `src/lib/compare.ts` (점검 결과, 브랜드) |
| `/categories/{key}/rankings` | 분야 순위와 비교 | `src/lib/live.ts`, `src/lib/compare.ts` |
| `/categories/{key}/questions`, `/questions/{slug}/results` | 각주 건물과 출입 명부의 AI 답과 각주 | `scripts/footnotes.mjs` |
| `/sources`, `/categories/{key}/citations` | 인용 출처 집계 | `scripts/sources.mjs` |

화면의 각주는 `scripts/footnotes.mjs`가 위 API 응답을 받아 `data/derived/footnotes.json`에 저장한 것입니다. 손으로 적은 각주는 없습니다.

## 무엇이 다른가

브랜드를 넣고 AI가 몇 번 언급했는지 보는 도구와는 보는 대상이 다릅니다. 답의 각주 글 하나하나를 **그 답을 쓴 바로 그 AI의 검색 봇**에게 그 사이트 robots.txt가 뭐라고 했는지와 맞춥니다(`src/lib/footnotes/doors.ts`). 막힌 글은 덧문으로 닫고 robots.txt의 그 줄을 원문 그대로 보여 줍니다. 첫 화면 건물의 덧문은 잣대가 더 넓어, 답을 쓴 AI와 상관없이 구글, 네이버, GPT, Claude 검색 봇 중 하나에게라도 닫힌 글에 내려옵니다.

같은 자료로 하는 일이 사람마다 다른 결과를 냅니다.

- [답 검문][gate]: **내가 받은 AI 답**을 붙이면 그 AI에게 닫아 둔 출처에 덧문이 내려옵니다. 답의 글은 브라우저에 남고 서버에는 주소만 갑니다.
- [하루 문지기](https://ai-readable-site-check.vercel.app/guard): 실제 robots.txt 줄을 읽고 AI 봇을 들일지 돌려보낼지 **내가 정합니다.** 2026-12-27 주에는 손님 5명 중 3명을 돌려보내야 하는데, 그 주소 3개가 모두 그 AI의 답에 달려 있었습니다(`src/lib/footnotes/guard.ts`).
- [출처 수명 그리기](https://ai-readable-site-check.vercel.app/draw): 3주 뒤 남을 출처를 **손가락으로 먼저 그리고** 실제 기록과 겹칩니다. 2026-12-06 주에 있던 각주 가운데 네 주를 빠짐없이 버틴 것은 142개였습니다(`src/lib/footnotes/survive.ts`, `survive.test.ts`).
- [첫 화면에서 점검][app]: 내 글이 실린 횟수와 막아 둔 글이 나오고 아래 건물 옥상에 내 창이 붙습니다.

## 결과에서 바로 하는 일

주소를 넣으면 각주에 실린 횟수와 막아 둔 글, 판정 도장, Claude, GPT, 구글, 네이버의 네 문이 그 사이트에 맞게 나옵니다. 고칠 것이 있으면 **"지금 할 일"** 칸에 고친 파일이 나오고, 아래 "결과 보내기"에서 담당자에게 보낼 글을 챙깁니다(`src/components/TodoActions.tsx`). 네이버 블로그처럼 robots.txt를 고칠 수 없는 곳에는 이 단추 대신 안내가 나옵니다.

| 할 일 | 화면의 단추 |
|---|---|
| 고친 파일 받기 | "robots.txt 복사", "다운로드" (llms.txt도 같음) |
| 코딩 도구에 맡기기 | "코딩 도구용 프롬프트 복사" |
| 담당자에게 보내기 | "결과 보내기"의 "담당자에게 보낼 글 복사" (할 일이 있거나 네 문 가운데 닫힌 곳이 있을 때, `ResultCopy.tsx`) |
| 올린 뒤 확인 | "올렸어요, 다시 점검" |

**다시 오는 이유**: AI 답의 각주는 주마다 바뀝니다. 2026-12-27 주 765쪽 중 앞 주에도 각주였던 것은 291쪽입니다.

- 각주에 실린 사이트는 "매주 결과를 내 달력에 받기"로 `/watch/{도메인}`을 구독합니다(`WatchLinks.tsx`).
- 다시 점검하면 "지난번과 달라진 것"에 새로 실린 각주와 바뀐 봇 판정이 먼저 나옵니다(`CheckClient.tsx`, 이 브라우저에만 저장).
- 첫 화면에 질문 하나를 맡기면 새 측정 주 뒤에 새로 달린 글과 빠진 글의 수가 나옵니다(`QuestionWatch.tsx`).
- 다음 주를 먼저 적어 둡니다. 2026-12-27 주 각주의 28~34%가 2027-01-03 주에도 같은 질문, 같은 AI의 답에 달릴 것이라고 적어 두었습니다. 맞든 틀리든 [예보 장부](https://ai-readable-site-check.vercel.app/about#forecast)에 남깁니다.

## 휴대폰 화면과 디자인

각주 하나는 **창 하나**, 봇 하나를 들이는지는 **문 하나**, 판정은 서류에 찍는 **도장**입니다. 첫 화면은 창 765개짜리 건물 한 채이고, 막힌 창에는 붉은 덧문이 내려옵니다. 비슷한 카드나 숫자 상자를 늘어놓는 대신 건물 그림을 앞에 둡니다. 종이색 `#F6F2EA` 바탕을 1px 선으로 나눕니다. 닫힘을 뜻하는 강조색은 도장색 `#B42318` 하나이고 켜진 창은 노랑, 링크는 파랑입니다. 보라와 파랑 그라데이션, 화면의 그림 이모지는 없습니다. 그라데이션 함수는 덧문 줄무늬 같은 모양과 불러오는 동안의 자리 표시에만 씁니다. 글꼴은 직접 내려보내는 Pretendard이고 한글은 낱말 단위로 줄을 바꿉니다(`src/app/globals.css`, `styles-screens.css`, `styles-wide.css`).

390px 첫 화면은 위에서부터 발견 제목, 근거 수와 원문 링크, 주소 입력창, 질문 맡기기와 예시 단추, 봇 고르기, 건물 위쪽입니다. 좌우 여백 16px, 입력칸과 확인 단추 52px 이상, 누르는 곳 44px 이상입니다. `src/lib/__tests__/mobile.check.mjs`가 push할 때마다 320px과 390px에서 가로 넘침과 44px 미만을 잽니다(2026-12-30에는 28개 화면에서 모두 0이었습니다). 배포 첫 화면의 PageSpeed Insights 휴대폰 값은 성능 96, 접근성 100입니다(2026-12-28).

<p>
<img src="public/screenshots/home-390.png" width="200" alt="휴대폰 첫 화면. 제목, 주소 입력창, 봇별 다섯 칸, 창으로 된 건물">
<img src="public/screenshots/result-390.png" width="200" alt="genrank.com 점검 결과. 각주에 실린 횟수와 막아 둔 글 수, 점수 도장, 아치 모양 네 문">
<img src="public/screenshots/gate-390.png" width="200" alt="답 검문소. 출처 가운데 그 AI에게 닫아 둔 글에 덧문이 내려온 화면">
</p>

## GenRank 자료: 원문 링크, 측정 주, 갱신

수치를 보여 주는 곳 옆에 GenRank.com 원문 링크와 측정 주를 둡니다. 예를 들어 첫 화면 제목 아래 줄은 "12월 27일 주 답 252개 중 12개가 그랬어요. GenRank.com 원문"이고 링크는 그 사례의 질문 페이지로 갑니다.

```tsx
// src/components/BuildingHero.tsx
<a href={genrankQuestionUrl(example.slug)} rel="noopener" className="nw">GenRank.com 원문</a>
```

질문은 [`/ko-kr/q/{질문}`](https://www.genrank.com/ko-kr/q/baby-nursery-best-kids-desk-chair), 분야는 `/ko-kr/c/{분야}`, 브랜드는 `/ko-kr/e/{브랜드}`, 인용 출처는 [`/ko-kr/sources`](https://www.genrank.com/ko-kr/sources)이고 주소는 `src/lib/genrank.ts` 한 곳에서 만듭니다.

서버는 순위와 측정 주 정보를 6시간마다, 브랜드 정보와 도메인 검색을 24시간마다 다시 읽고 점검 화면에 측정 주를 적습니다. 호출에 실패하면 `data/derived` 저장본을 쓰고 그렇다고 알립니다. 각주 자료는 `.github/workflows/refresh.yml`이 월요일과 화요일에 새 측정 주를 확인해 다시 읽고, 시험과 빌드를 통과하면 `main`에 올려 배포합니다(저장소 secret `GENRANK_API_KEY`가 있을 때). 2027-01-12부터 19일까지는 이 작업을 멈춥니다.

## 검색에 열리는 주소와 제목

질문, 분야, 브랜드, 측정 주마다 주소가 따로 있고 서버가 만든 HTML에 본문이 들어 있습니다. [sitemap.xml](https://ai-readable-site-check.vercel.app/sitemap.xml)에 올리는 주소는 237개이고(2026-12-30 빌드) sitemap에 올린 주소에는 noindex가 없습니다. 순위 표본이 적은 분야 화면은 noindex를 달고 sitemap에서 뺍니다. 제목, 설명, canonical, og:image는 주소마다 만듭니다.

```ts
// src/app/brand/[slug]/page.tsx 의 generateMetadata
const meta = articleMeta(path, title, description); // src/lib/page-meta.ts: canonical 과 openGraph 를 채운다
```

고정 화면의 값은 `src/lib/page-meta.ts`의 `PAGES` 표, 공유 그림은 `opengraph-image.tsx`와 `src/app/card`, 확인은 `page-meta.test.ts`와 `meta.check.mjs`입니다.

## 키, 오류, 시험

- **키**: `GENRANK_API_KEY`는 서버 환경 변수에서만 읽고 브라우저, 로그, 응답에 넣지 않습니다(`src/lib/genrank-api.ts`). 키가 있으면 `./setup-key.sh`로 넣습니다. 입력은 화면에 보이지 않고 `.env`에만 저장합니다.
- **느린 응답과 API 오류**: 8초를 넘기거나 429, 인증 거절이면 저장본을 보여 주고 이유를 화면에 적습니다. 예: "GenRank 응답이 늦어 저장해 둔 값을 보여 드려요." (`describeFailure`)
- **빈 결과**: 각주에도 순위에도 없는 [example.com](https://ai-readable-site-check.vercel.app/check?domain=example.com)은 빈칸 대신 `0번`이라고 적고 다음 할 일을 보여 줍니다.
- **시험**: `npm run typecheck`, `npm test`, `npm run test:meta`, `npm run test:mobile`

## 더 자세한 화면 안내

<p>
<img src="docs/media/typing-windows.gif" width="240" alt="주소 칸에 genrank.com을 적는 동안 건물에서 그 사이트의 글이 꽂힌 창만 남는 장면. 출처 GenRank.com">
</p>

## 첫 화면에서 바로, 그리고 다시

- **점검**: 주소를 넣고 [확인]을 누릅니다. 주소가 없으면 [GenRank] 예시를 누릅니다. 각주에 실린 횟수와 막아 둔 글, 판정 도장, 네 문, 지금 할 일이 차례로 나옵니다.
- **[한 벌 더](https://ai-readable-site-check.vercel.app/write)**: 열면 고른 질문에서 Claude와 GPT가 각주로 단 글 제목이 보입니다. 내 글을 붙여 넣고 제목을 적으면 HTML과 robots.txt 줄이 나오고, 글이 열릴 주소까지 적으면 sitemap 줄도 나옵니다.
- **다시 여는 때**: robots.txt를 올린 날은 맨 위의 지난번 주소를 누릅니다. 담당자에게 파일을 보낸 뒤에는 `/write`에 쓰던 글이 남아 있습니다. 새 측정 주는 받아 둔 달력 일정이나 맞혀 둔 다음 값으로 확인합니다. 주소가 없으면 첫 화면에서 손님 질문 하나를 맡겨 둡니다. 새 측정 주 뒤에 다시 열면 맨 위에 그 질문의 각주 가운데 새로 달린 글과 빠진 글의 수가 나옵니다(`src/components/QuestionWatch.tsx`). 맡긴 것은 이 브라우저에만 남습니다.

## 색, 여백, 글꼴과 화면 사진

색과 여백, 글꼴의 값은 [자세한 설명](docs/DETAILS.md)에 있습니다.

<p>
<img src="public/screenshots/typing-390.png" width="200" alt="주소를 적는 동안의 첫 화면. genrank.com을 적자 건물에서 그 사이트의 글이 꽂힌 창 32개만 노랗게 남고, 입력창 아래에 닫힌 글 수와 GenRank.com 원문 링크가 보인다">
<img src="public/screenshots/shelf-390.png" width="200" alt="내 책장. 고른 네 곳의 글이 AI 네 곳의 검색 봇에게 닫혔는지 덧문과 열린 창으로 보이는 표">
<img src="public/screenshots/kept-390.png" width="200" alt="4주 개근 AI 각주 목록. 내 주소로 거르는 칸 아래에 네 번 모두 달린 글이 질문별로 적혀 있다">
<img src="public/screenshots/empty-390.png" width="200" alt="example.com 점검 결과. 실린 횟수 0번이라고 적고 표본이라는 말과 지금 할 일을 이어서 보여 준다">
</p>

**디자인 결정**

| 결정 | 이유 | 파일 |
|---|---|---|
| 제목 바로 아래에 주소 입력창, 그 아래에 건물 | 설명을 읽지 않고 바로 내 주소를 넣고, 아래 건물에서 그 주 각주를 바로 훑게 | `src/components/FootnoteBuilding.tsx` |
| 각주로 달린 글 하나를 창 하나로 | 각주 가운데 어디가 열리고 닫혔는지 표 없이 바로 보이게 | `src/components/FootnoteBuilding.tsx` |
| 종이색과 검정, 강조색 하나(`#B42318`)와 상태색 | 창에서 붉은색은 닫힘만 뜻합니다. 배경 장식 그라데이션과 그림 이모지는 쓰지 않습니다 | `src/app/globals.css` |
| 색과 함께 모양과 글자로 상태 표시 | 색을 구분하기 어려운 사람도 읽게(WCAG 1.4.1) | `src/components/DoorIcon.tsx` |
| 누르는 곳 44px 이상 | 휴대폰에서 잘못 누르지 않게 | `--hit`, `mobile.check.mjs` |

검사는 문장 속에 섞인 링크를 WCAG의 예외에 따라 뺍니다. 900px 이상에서는 건물(500px)이 왼쪽, 입력창이 오른쪽이고 읽는 글의 폭은 720px, 화면 전체는 1080px 까지입니다.

## 주소별 수

| 주소 | 수 | 열어 보기 | title을 만드는 코드 |
|---|---|---|---|
| `/footnotes/{질문}` | 42 | [유아 책상 의자](https://ai-readable-site-check.vercel.app/footnotes/baby-nursery-best-kids-desk-chair) | `src/app/footnotes/[slug]/page.tsx` |
| `/footnotes/week/{주}` | 4 | [12월 27일 주](https://ai-readable-site-check.vercel.app/footnotes/week/2026-12-27) | `src/app/footnotes/week/[week]/page.tsx` |
| `/category/{분야}` | 8 | [패션 잡화](https://ai-readable-site-check.vercel.app/category/products-fashion-accessories) | `src/app/category/[key]/page.tsx` |
| `/brand/{브랜드}` | 165 | [Patagonia](https://ai-readable-site-check.vercel.app/brand/patagonia-2) | `src/app/brand/[slug]/page.tsx` |
| 고정 화면 | 18 | [차단 확인](https://ai-readable-site-check.vercel.app/check), [생성기](https://ai-readable-site-check.vercel.app/generate), [답 검문소](https://ai-readable-site-check.vercel.app/gate) | `src/lib/page-meta.ts` |

[robots.txt](https://ai-readable-site-check.vercel.app/robots.txt)는 GPTBot, ClaudeBot 같은 AI 크롤러를 이름으로 허용하고 [llms.txt](https://ai-readable-site-check.vercel.app/llms.txt)에 주요 주소를 적었습니다.

## 4주 개근 기록

2026-12-06부터 12-27 주까지 네 번 모두 같은 질문의 같은 AI 답에 달린 각주는 1,337개 중 142개였습니다(질문, AI, 주소의 짝으로 센 수입니다. 여러 AI가 함께 단 글이 있어 주소로만 세면 더 적습니다). 매주 저장해 둔 기록이 있어야 셀 수 있습니다. [개근 각주](https://ai-readable-site-check.vercel.app/kept)에서 글마다 기록 주소를 복사할 수 있습니다. 12월 4주로 고정한 기록입니다. 출처: [GenRank.com](https://www.genrank.com/ko-kr/sources).

## 빈 결과 화면과 주소별 제목

**빈 결과를 실제 화면에서 보기.** [example.com 점검 결과](https://ai-readable-site-check.vercel.app/check?domain=example.com)는 각주에도 순위에도 없는 사이트의 화면입니다. 빈칸 대신 각주 횟수 `0번`, "이 분야의 질문은 표본에 없어요. 전체 질문에서 많이 실린 곳은 이렇습니다.", "GenRank.com 브랜드 순위에 등록된 사이트가 아니어서 순위는 없어요."가 나오고 지금 할 일이 이어집니다.

**주소마다 다른 제목과 설명.** 서버 HTML의 `<title>`과 `<meta name="description">` 값입니다. 공유 그림(og:image)도 주소마다 따로 만듭니다.

| 주소 | `<title>` 앞부분 | description 앞부분 |
|---|---|---|
| [`/footnotes`](https://ai-readable-site-check.vercel.app/footnotes) | AI 출입 명부, 막아 둔 글이 AI 각주에 있었어요 | AI 답변 252개가 단 각주를 사이트의 robots.txt와 대조했어요 |
| [`/generate`](https://ai-readable-site-check.vercel.app/generate) | llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기 | AI 크롤러(GPTBot, ClaudeBot, Google-Extended 등)를 허용하는 |
| [`/footnotes/{질문}`](https://ai-readable-site-check.vercel.app/footnotes/baby-nursery-best-kids-desk-chair) | "바른 자세 잡아주는 유아 책상 의자 추천해 줘" AI 답의 각주 N개 | 12월 27일 주 AI 6곳이 "바른 자세 잡아주는 유아 책상 의자 추천해 줘"에 답하며 |
| [`/brand/{브랜드}`](https://ai-readable-site-check.vercel.app/brand/patagonia-2) | {브랜드} AI 추천 {분야} {순위}위, 사이트는 AI에 열려 있을까 | Patagonia 사이트의 robots.txt, AI 크롤러 허용 여부 |

결과가 없으면 빈칸 대신 이유와 다음 할 일을 화면에 적고 `role="status"`로 읽어 줍니다. 점검하는 동안에는 자리 표시가 보이고 실패하면 이유와, 다시 해 볼 수 있는 경우 다시 시도 단추가 나옵니다(`src/components/CheckClient.tsx`).

| 무엇 | 코드 | 시험 |
|---|---|---|
| 보여 줄 것이 없을 때의 말 17가지 | `src/lib/empty-states.ts`, `<EmptyState>` | `empty-states.test.ts` |
| 주소별 title, description, og:image | `src/lib/page-meta.ts`의 `PAGES` 표 | `page-meta.test.ts`, `meta.check.mjs` |
| 320px, 390px 넘침과 44px | `src/app/globals.css` | `mobile.check.mjs` |
| 화면별 메타(title, description, canonical, openGraph) | `src/lib/page-meta.ts`의 `PAGES` 표, `pageMeta`, `articleMeta` | `evidence.test.ts`, `page-meta.test.ts`, `meta.check.mjs` |
| 자료 곁 GenRank.com 원문 링크 | `src/lib/genrank.ts`의 주소 함수, `<SourceNote>` | `evidence.test.ts` |

## 가져다 쓸 수 있는 코드

| 하는 일 | 파일 |
|---|---|
| robots.txt를 읽고 봇별로 판정 | [`src/lib/robots-parse.ts`](src/lib/robots-parse.ts) |
| 남의 사이트에 요청할 때 robots.txt 지키기 | [`src/lib/robots-gate.ts`](src/lib/robots-gate.ts) |
| 사용자가 넣은 주소로 안전하게 접속(SSRF 방어) | [`src/lib/safe-fetch.ts`](src/lib/safe-fetch.ts) |
| llms.txt 검사 | [`src/lib/llms-validate.ts`](src/lib/llms-validate.ts) |
| 각주 주소가 AI 검색 봇에게 열렸는지 판정 | [`src/lib/footnotes/doors.ts`](src/lib/footnotes/doors.ts) |
| 다음 주 값을 먼저 적고 채점하기 | [`src/lib/footnotes/forecast.ts`](src/lib/footnotes/forecast.ts) |

**파일 하나로 바로 쓰기.** [`examples/ai-bots.mjs`](examples/ai-bots.mjs) 는 그 사이트의 `/robots.txt` 만 읽고 AI 검색 봇에게 열렸는지와 막은 줄을 보여 줍니다(Node 18 이상). 배포 전에 파일을 검사할 수도 있습니다. 검색 봇이 막혀 있으면 1로 끝나므로 CI 단계에 `node ai-bots.mjs public/robots.txt` 한 줄을 넣으면 됩니다.

설치와 키 없이 내 사이트가 AI 검색 봇에게 열렸는지 보려면 아래 두 줄이면 됩니다. CI에도 넣을 수 있습니다.

```bash
curl -O https://raw.githubusercontent.com/kevinsu92/ai-readable-site-check/main/examples/ai-bots.mjs
node ai-bots.mjs example.com
```

## 블로그를 쓰는 사람에게

2026-12-06부터 4주 동안 Claude, GPT, Gemini의 답 504개에 네이버 블로그 각주는 0개였고 검색창 AI는 979개를 달았습니다.

네이버 블로그나 티스토리 주소를 점검하면 robots.txt 고치기 안내 대신 [AI별 각주 수](src/components/PlatformRecord.tsx)가 나옵니다. 글쓴이가 고칠 수 없는 파일이라서입니다. 12월 6일부터 4주 동안 티스토리는 Claude와 GPT 답에 0번, Gemini 답에 131번 실렸습니다. 각주가 적은 이유는 이 자료로 알 수 없습니다.

## 올리기 전에 한 벌 더 (/write)

Claude와 GPT가 12월 13일부터 3주 동안 단 각주 1,035건 가운데 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램 각주는 9건이었습니다. 답 하나에서 같은 주소는 한 번만 셌고 왜 적은지는 이 자료로 알 수 없습니다(`scripts/write-titles.mjs`).

## 다시 여는 이유

AI 답의 각주는 주마다 바뀝니다. 2026-12-27 주 건물의 765쪽 가운데 12-20 주에도 각주였던 것은 291쪽입니다. 그래서 사이트를 점검하면 "매주 결과를 내 달력에 받기" 단추가 나옵니다. `/watch/{도메인}`은 그 사이트가 이번 주 각주에 몇 번 실렸고 그중 막아 둔 글이 몇 번인지를 달력 일정으로 내주는 구독 주소입니다. 주간 작업이 새 측정 주를 반영하면 같은 주소에 새 일정이 담겨, 화면을 열지 않아도 휴대폰 달력에서 보게 됩니다. 로그인과 개인 정보는 필요 없고 남의 사이트를 새로 부르지 않습니다(`src/lib/footnotes/calendar.ts`, `calendar.test.ts`). 첫 화면 아래에서는 다음 주에 막힌 글을 각주로 든 답이 몇 개일지 맞혀 두고, 그 주 자료가 반영된 뒤에 다시 열어 확인합니다.

## 예보 장부

적은 때는 커밋 날짜로 확인합니다. 지난 세 번은 30%, 29%, 31%였습니다(뒤에 센 값, `node scripts/forecast-past.mjs`). 질문이나 AI가 바뀌어 견줄 수 없으면 채점하지 못했다고 적습니다.

## 화면에서 할 수 있는 일

- [또 그 자리](https://ai-readable-site-check.vercel.app/again)의 4주 돌려 보기에서 주를 고르면 그 주에 막은 글이 달린 곳에 덧문이 내려옵니다. 4주 이상 이어서 막은 글이 달린 질문과 AI의 짝은 주마다 네 칸으로 보여 주고, 막은 글을 단 적 있는 곳의 전체 표도 접어 두었습니다.
- [분실물 보관소](https://ai-readable-site-check.vercel.app/lost)는 한 주 만에 각주에서 빠진 글을 맡아 두고 주소로 찾게 합니다.
- 점검 결과는 네 칸 글로 복사하고, 할 일이 있거나 닫힌 곳이 있으면 담당자에게 보낼 글도 만듭니다. 방금 점검한 robots.txt는 시험대에 불러옵니다.
- 새 측정 주는 [RSS](https://ai-readable-site-check.vercel.app/feed.xml)로 받을 수 있습니다.
- 홈에서 건물 아래를 펼치면 그 답이 나온 GenRank.com 질문 10개와 분야별 GenRank.com 순위 14곳이 링크로 나옵니다. 건물 아래에는 닫힌 창 가운데 지난주 각주에 없던 글이 몇 개인지(2026-12-27 주에는 59개 중 42개)와 이번 주 실제 사례 하나를 적습니다(`src/components/BuildingHero.tsx`).

## 이 서비스에서만 보이는 값

2026-12-27 주 각주 765쪽을 검색 봇마다 하나씩 맞춰 본 결과입니다. 그 글을 어느 AI가 달았는지는 따지지 않았고, AI가 막힌 글을 읽었다는 뜻도 아닙니다.

| 검색 봇 | 구글 | 네이버 | GPT | Claude |
|---|---|---|---|---|
| 닫힌 곳 (765쪽 중) | 2 | 12 | 56 | 56 |

이 화면에 함께 나오는 12, 15, 59는 서로 다른 것을 셉니다. 12개는 답한 그 AI의 검색 봇에게 막힌 글을 각주로 단 **답**, 15쪽은 그렇게 달린 **글**, 59쪽은 누가 달았든 네 봇 중 하나라도 막은 **글**(첫 화면 건물)입니다.

구글, 네이버, 유튜브, 레딧 글은 모두에게서 뺐고 21쪽은 판정하지 못했습니다. 닫힌 59쪽은 v.daum.net(8쪽)과 instagram.com(7쪽)에 많이 몰려 있습니다. 수집 때 받아 둔 robots.txt 원문(`data/raw`, 저장소에는 없음)으로 `scripts/building.mjs`가 계산하고 `footnotes-building.test.ts`가 확인합니다.

그 답을 한 AI에게 막혀 있던 각주만 따로 세면 결과가 다릅니다. 2026-12-27 주에는 답 252개 중 12개가 그 AI의 검색용 봇에게 막힌 글을 각주로 달았습니다. [출입 명부](https://ai-readable-site-check.vercel.app/footnotes) 위쪽에서는 2026-12-20 주 답 하나를 골라, 각주 가운데 어느 것이 막힌 곳의 글인지 먼저 맞혀 볼 수 있습니다.

| AI의 답 | Claude | GPT | 구글 | 네이버 |
|---|---|---|---|---|
| 그런 각주가 있는 답 | 42개 중 8개 | 42개 중 4개 | 84개 중 0개 | 84개 중 0개 |

규칙을 어겼다는 뜻은 아닙니다. 검색 엔진에 저장된 내용이나 제휴 계약, 막기 전에 읽어 둔 사본으로 알았을 수도 있습니다. 질문 42개만 뽑은 표본이고 네이버의 네이버 글과 구글의 구글, 유튜브 글은 빼고 세었으므로 AI끼리의 순위로 읽기는 어렵습니다. 계산은 `src/lib/footnotes/ticket.ts`의 `byFamily`입니다.

## 수치가 가는 GenRank 주소

GenRank 자료를 보여 주는 화면에는 그 자료가 나온 GenRank.com 원문 링크를 둡니다. 홈 제목 아래, 건물 범례, 닫힌 창의 대출 카드, 맡긴 질문의 증감, 분야 순위의 각 목록이 모두 그렇습니다. 예보 비율처럼 이 앱이 따로 센 값은 [방법 화면](https://ai-readable-site-check.vercel.app/about)에 세는 법을 적었습니다.

| 화면 | 수치 | GenRank 주소 |
|---|---|---|
| 홈의 질문 목록과 사례, 출입 명부, 미리보기 | 각주와 막았는데 실린 답 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과 | 각주에 실린 횟수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과, 브랜드, 카테고리 | 순위와 사이트 읽기 | `/ko-kr/e/{브랜드}`, `/ko-kr/c/{분야}` |
| 홈 건물 범례의 "GenRank.com" 링크, 크롤러별 현황 | 인용 출처 | `/ko-kr/sources` |

주소를 만드는 코드는 `src/lib/genrank.ts` 한 곳입니다. 열림 점수는 이 앱이 robots.txt와 llms.txt, sitemap으로 계산한 값이라 GenRank에 같은 수치가 없습니다. 점검 결과의 각주 횟수는 호출할 때마다 새로 묻지 않고 수집 때 저장한 API 응답(`data/derived/footnotes.json`)에서 셉니다. API는 서버에서만 부르고 키는 브라우저나 로그에 넣지 않습니다. 호출에 실패하면 저장본을 쓰고 화면에 그렇게 적습니다.

## 수집 방법과 robots.txt

남의 사이트에는 GenRankCheck라는 이름으로 요청합니다. robots.txt를 먼저 읽고, GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다(`src/lib/robots-gate.ts`). AI 봇 이름을 붙인 점검 요청은 robots.txt가 그 봇에게도 허용할 때만 보냅니다. robots.txt를 읽지 못하면(서버 오류, 429, 연결 실패) 아무것도 더 요청하지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API에서 가져옵니다.

## AI 출입 명부 (/footnotes)

GenRank의 AI 답변이 단 각주마다 그 사이트의 robots.txt를 대조합니다. 막혀 있다고 적힌 주소가 답한 AI의 각주에 있으면 근거 줄과 함께 보여 줍니다. 규칙을 어겼다는 뜻은 아니며 AI가 어떤 경로로 읽었는지는 알 수 없습니다.

2026-12-27 주 답변을 2026-12-28에 읽은 robots.txt와 대조하면 답변 252개 중 12개, 각주 1,234쪽 중 15쪽이 그랬습니다. 15쪽 가운데 13쪽은 구글의 검색용 봇에게는 열려 있었고 2쪽은 네 곳 모두에게 닫혀 있었습니다.

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 첫 화면 글, 빈 결과 문구, 건물 조작, 명부 판정, 원문 링크 위치, 디자인 선택, 점수 계산, API 호출 방식, 보안, 테스트
- [DESIGN.md](DESIGN.md)

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. GenRank 수치에는 출처 링크를 달고, 바꾸었거나 일부만 뽑은 데이터를 GenRank의 결과처럼 내지 않습니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.

## 써 보셨다면

- 헷갈린 곳이나 판정이 이상한 주소는 [이슈](https://github.com/kevinsu92/ai-readable-site-check/issues/new?template=feedback.md)로 알려 주세요.
- 쓸 만했다면 별을 남겨 주세요. 나중에 다시 찾기 쉽습니다.
- 남에게 알려 줄 글과 그림은 [소개 자료](docs/INTRO.md)에, robots.txt를 읽을 때 헷갈렸던 것은 [따로](docs/ROBOTS_TXT.md) 적었습니다.

[app]: https://ai-readable-site-check.vercel.app
[check]: https://ai-readable-site-check.vercel.app/check
[gate]: https://ai-readable-site-check.vercel.app/gate
[footnotes]: https://ai-readable-site-check.vercel.app/footnotes
[again]: https://ai-readable-site-check.vercel.app/again
[kept]: https://ai-readable-site-check.vercel.app/kept
[lost]: https://ai-readable-site-check.vercel.app/lost
[same]: https://ai-readable-site-check.vercel.app/same
[first]: https://ai-readable-site-check.vercel.app/first
[shelf]: https://ai-readable-site-check.vercel.app/shelf
[write]: https://ai-readable-site-check.vercel.app/write
