# AI에게 읽히는 사이트인가

[![CI](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml)

홈페이지가 있는 쇼핑몰과 블로그 운영자가 새 글을 배포하기 전날 여는 웹 서비스입니다. AI 답의 각주를 그 사이트의 robots.txt와 맞춰 봅니다(Next.js, MIT).

**AI가 자기 검색 봇에게 오지 말라고 적어 둔 글을 답의 각주로 달았습니다.** GenRank API로 받은 2026-12-27 주 답 252개 가운데 12개가 그랬습니다. 읽었다는 뜻은 아닙니다. 12개 중 8개(모두 Claude)는 Claude의 검색 봇을 이름으로 적어 막은 글이 있었고, 4개(모두 GPT)는 모든 봇(`*`)에게 적은 줄에 걸린 주소였습니다. 그 4개에는 상품 화면과 연결 주소처럼 글이 아닌 곳이 있습니다.

**[바로 써 보기][app]** (가입 없음)

- 첫 화면의 창 하나가 AI가 각주로 든 글 하나입니다. 봇을 고르면 그 봇에게 닫힌 창에 덧문이 내려옵니다.
- [내 주소 점검][check]: 각주에 실린 횟수와 봇별 열림을 보고 고칠 robots.txt와 llms.txt를 받습니다.
- [답 검문][gate]: 받은 AI 답을 붙이면 그 AI에게 오지 말라고 적어 둔 출처에 덧문이 내려옵니다. 답의 글은 브라우저에 남고 서버에는 주소만 갑니다.
- 지난 기록: [막아 둔 글의 명부][footnotes], [4주째 이어진 자리][again], [4주 개근][kept], [빠진 각주의 분실물][lost]
- 같은 글, 다른 결론: [같은 글을 달고도 1위가 갈린 질문][same]을 펴 보고, [믿는 곳이 몇 번 1위였는지][first] 켜 봅니다.
- 글 올리는 사람: [내 책장][shelf]에서 자주 보는 곳의 출입을 보고, [올리기 전에 한 벌 더][write]로 홈페이지용 파일을 만듭니다.
- 코드만 쓰려면 [가져다 쓸 코드](#가져다-쓸-수-있는-코드)를 보세요.

<p>
<img src="public/screenshots/home-390.png" width="240" alt="휴대폰 첫 화면. 제목, 예보 한 줄, 주소 입력창, 봇별 다섯 칸, 건물">
<img src="public/screenshots/write-390.png" width="240" alt="올리기 전에 한 벌 더 화면">
</p>

## 실행

Node 22.18 이상이 필요하고 API 키가 없어도 저장본으로 켜집니다.

```bash
git clone https://github.com/kevinsu92/ai-readable-site-check.git
cd ai-readable-site-check
npm ci && npm run dev        # http://localhost:3000
npm run typecheck && npm test
```

## 쓴 GenRank API 경로

데이터는 [GenRank.com](https://www.genrank.com)의 AI 답과 순위이고 기준 주소는 `https://www.genrank.com/api/v2`입니다. 키 `GENRANK_API_KEY`는 서버에서만 읽고 브라우저, 로그, 응답에 넣지 않습니다.

| 경로 | 화면에 쓰는 곳 | 부르는 코드 |
|---|---|---|
| `/runs` | 홈에서 새 측정 주 확인 | `src/lib/live.ts` (`src/app/page.tsx`) |
| `/entities/search?domain=` | 입력한 도메인의 브랜드 찾기 | `src/lib/live.ts` (`/check`, `/api/check`) |
| `/entities/{id}/overview` | 순위, 사이트 읽기, 인용 출처 | `src/lib/live.ts`, `src/lib/compare.ts` (점검 결과, 브랜드) |
| `/categories/{key}/rankings` | 분야 순위와 비교 | `src/lib/live.ts`, `src/lib/compare.ts` |
| `/categories/{key}/questions`, `/questions/{slug}/results` | 각주 건물과 출입 명부의 AI 답과 각주 | `scripts/footnotes.mjs` |
| `/sources`, `/categories/{key}/citations` | 인용 출처 집계 | `scripts/sources.mjs` |

서버는 순위와 측정 주 정보를 6시간마다, 브랜드 정보와 도메인 검색을 24시간마다 다시 읽고 점검 화면에 측정 주를 적습니다. 호출에 실패하면 `data/derived` 저장본을 쓰고 그렇다고 알립니다. 각주 자료는 `.github/workflows/refresh.yml`이 월요일과 화요일에 새 측정 주를 확인해 다시 읽고, 시험과 빌드를 통과하면 `main`에 올려 배포합니다(저장소 secret `GENRANK_API_KEY`가 있을 때). 2027-01-12부터 19일까지는 이 작업을 멈춥니다.

"내 글이 AI 답에 실렸다"에서 한 걸음 더 들어갑니다. 실린 글 주소를 그 답을 쓴 AI의 검색 봇 규칙에 하나씩 대 보고, 막아 두었는데도 실린 글에는 덧문을 내립니다. 명부를 펴면 막는 robots.txt 줄이 원문 그대로 나옵니다.

키가 있으면 `./setup-key.sh`로 넣습니다. 입력은 화면에 보이지 않고 `.env`에만 저장합니다.

## 휴대폰 첫 화면 (390px)

위에서부터 발견 제목, 근거 수와 원문 링크, 예보 한 줄, 주소 입력창, 건물 순서의 한 단입니다. 390×844에서는 예시 주소와 방문객 고르기까지 한 화면에 보이고 320px에서는 제목, 입력창, 확인 단추가 640px 안에 듭니다. 좌우 여백은 16px이고 입력칸과 확인 단추는 52px 이상, 누르는 곳은 44px 이상입니다. 사람이 push할 때마다 `src/lib/__tests__/mobile.check.mjs`가 320px과 390px에서 재며, 2026-12-29에는 28개 화면에서 가로 넘침과 44px 미만이 모두 0이었습니다. 아래 그림의 수는 2026-12-27 주 값입니다.

<p>
<img src="docs/media/typing-windows.gif" width="240" alt="주소 칸에 genrank.com을 적는 동안 건물에서 그 사이트의 글이 꽂힌 창만 남는 장면. 출처 GenRank.com">
</p>

```text
AI가 자기 봇에게 오지 말라고 적은 글을 각주로 달았어요
12월 27일 주 답 252개 중 12개가 그랬어요. 읽었다는 뜻은 아니에요. GenRank.com 원문
예보. 12월 27일 주 각주 28~34%가 다음 주 같은 답에도 달려요. 1월 5일 채점. 맞을까요? 네 아니요
내 사이트 점검
배포 전날, AI 각주에 내 글이 실렸는지 확인
[ 내 사이트 주소                ] [확인]
유아 책상 의자 답에 새 각주 14개, 다음 확인 1월 5일 +
예시: [이 사이트] [GenRank]
AI 봇 접속은 robots.txt가 허용할 때만 (끌 수 있어요) +
누구에게 닫혔나 GenRank.com, 12월 27일 주
[하나라도 59][구글 2][네이버 12][GPT 56][Claude 56]
▟ 창 765개짜리 건물. 켜진 창은 열림, 붉은 덧문은 닫힘 ▙
막은 글을 단 12개 답 가운데 3개는 같은 질문, 같은 AI가 4주째예요.
막힌 글 보기. 12월 개근 각주 142개. 분실물 914개. 내 책장
같은 글, 다른 1위. 1위에 불 켜기
[AI 답 검문해 보기] 작은 칸
0개   4주 동안 Claude, GPT, Gemini 답 504개에 달린 네이버 블로그 각주
블로그에 올리기 전에 한 벌 더
```

**다음 주를 먼저 적습니다.** 2026-12-27 주 각주의 28~34%가 2027-01-03 주에도 같은 질문, 같은 AI의 답에 달릴 것이라고 적어 두었습니다. 맞든 틀리든 [예보 장부](https://ai-readable-site-check.vercel.app/about#forecast)에 남깁니다.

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

결과가 없으면 빈칸 대신 이유와 다음 할 일을 화면에 적고 `role="status"`로 읽어 줍니다. 점검하는 동안에는 자리 표시가 보이고 실패하면 이유와, 다시 해 볼 수 있는 경우 다시 시도 단추가 나옵니다(`src/components/CheckClient.tsx`). 실제로 나오는 말의 예입니다.

| 상황 | 화면에 나오는 말 |
|---|---|
| 카테고리 검색 결과 없음 | ‘검색어’에 맞는 카테고리가 없어요. 검색어를 줄이거나 필터를 풀어 보세요. |
| 브랜드 인용 기록 0건 | 이 브랜드를 AI 답변이 인용한 출처 기록이 아직 0건이에요. 새로 쌓이면 이 자리에 나와요. |
| 순위 표본 0곳 | 이번 주 이 카테고리의 순위 표본이 0곳이에요. 새 주 측정이 반영되면 채워져요. |
| 데이터를 못 받음 | 카테고리 데이터를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요. |

| 무엇 | 코드 | 시험 |
|---|---|---|
| 보여 줄 것이 없을 때의 말 17가지 | `src/lib/empty-states.ts`, `<EmptyState>` | `empty-states.test.ts` |
| 주소별 title, description, og:image | `src/lib/page-meta.ts`의 `PAGES` 표 | `page-meta.test.ts`, `meta.check.mjs` |
| 320px, 390px 넘침과 44px | `src/app/globals.css` | `mobile.check.mjs` |

## 첫 화면에서 바로, 그리고 다시

- **점검**: 주소를 넣고 [확인]을 누릅니다. 주소가 없으면 [GenRank] 예시를 누릅니다. 각주에 실린 횟수와 막아 둔 글, 판정 도장, 네 문, 지금 할 일이 차례로 나옵니다.
- **[한 벌 더](https://ai-readable-site-check.vercel.app/write)**: 12월 13일부터 3주 동안 Claude와 GPT가 단 각주 1,035건 가운데 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램 각주는 9건이었습니다. 열면 고른 질문에서 Claude와 GPT가 각주로 단 글 제목이 보입니다. 내 글을 붙여 넣고 제목을 적으면 HTML과 robots.txt 줄이 나오고, 글이 열릴 주소까지 적으면 sitemap 줄도 나옵니다.
- **다시 여는 때**: robots.txt를 올린 날은 맨 위의 지난번 주소를 누릅니다. 담당자에게 파일을 보낸 뒤에는 `/write`에 쓰던 글이 남아 있습니다. 새 측정 주는 받아 둔 달력 일정이나 맞혀 둔 다음 값으로 확인합니다. 주소가 없으면 첫 화면에서 손님 질문 하나를 맡겨 둡니다. 새 측정 주 뒤에 다시 열면 맨 위에 그 질문의 각주 가운데 새로 달린 글과 빠진 글의 수가 나옵니다(`src/components/QuestionWatch.tsx`). 맡긴 것은 이 브라우저에만 남습니다.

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

## 색, 여백, 글꼴과 화면 사진

배포 첫 화면을 PageSpeed Insights 로 잰 값은 휴대폰 기준 성능 96, 접근성 100, 권장사항 100, 검색엔진 최적화 100입니다(2026-12-28, 잴 때마다 조금 달라집니다).

화면의 모양은 세 가지에서 왔습니다. 각주 하나는 창 하나(홈의 건물), 봇 하나를 들이는지는 문 하나(Claude, GPT, 구글, 네이버), 판정은 서류에 찍는 도장입니다. 그래서 배경은 종이색이고 상자 대신 가는 선으로 나눕니다.

**색.** 흰 화면 대신 종이색 `#F6F2EA` 에 검정 `#1B1A17` 로 씁니다. 각주가 달린 글을 읽는 서비스라 문서처럼 보이게 했습니다. 단추와 강조 수치는 도장색 `#B42318`, 링크는 남색 `#1F4E79` 입니다. 종이색 위 대비는 본문 15.6, 보조 글 `#5A5448` 6.7, 도장색 5.9, 링크 7.8 입니다. 건물은 벽 `#1B1A17`, 열린 창 `#E9B949`, 덧문 `#E8452F` 세 색이고 덧문은 색 말고 가로줄 무늬로도 구분합니다. 어두운 화면에서는 바탕 `#14130F`, 글 `#EDE8DC`, 도장색 `#FF8F7A` 로 바뀝니다.

**여백.** 4, 8, 16, 24, 40, 64px 여섯 단계(`--s1`~`--s6`)가 기본입니다. 휴대폰 좌우 여백은 16px, 큰 덩어리 사이는 40px 이고 상자를 겹치는 대신 1px 선으로 나눕니다. 누르는 곳은 44px 이상(`--hit`), 휴대폰 주소 입력칸과 확인 단추는 52px 이상입니다.

**글꼴.** Pretendard 를 서비스 서버에서 직접 내려보냅니다. 본문은 16px 에 줄 간격 1.65, 보조 글은 13.5px 가 기본입니다. 표와 도장처럼 좁은 곳은 11px 부터 15px 까지 쓰고 제목과 큰 수만 따로 키웁니다. 홈 제목은 `clamp(21px,5.6vw,30px)`(900px 이상은 40px), 다른 화면 제목은 `clamp(28px,7vw,40px)` 입니다. 한글은 낱말 단위로 줄을 바꾸고(`word-break: keep-all`) 숫자는 폭이 같은 숫자(`tabular-nums`)를 써서 비교할 때 자리가 흔들리지 않습니다.

<p>
<img src="public/screenshots/typing-390.png" width="200" alt="주소를 적는 동안의 첫 화면. genrank.com을 적자 건물에서 그 사이트의 글이 꽂힌 창 32개만 노랗게 남고, 입력창 아래에 닫힌 글 수와 GenRank.com 원문 링크가 보인다">
<img src="public/screenshots/result-390.png" width="200" alt="genrank.com 점검 결과. 도메인 이름, 이번 주 각주에 실린 횟수와 막아 둔 글 수, 실린 질문 목록, 점수 도장, 아치 모양 네 문이 차례로 보인다">
<img src="public/screenshots/blog-390.png" width="200" alt="티스토리 점검 결과. AI 여섯 곳을 실림과 없음으로 나눈 여섯 칸 아래에 AI별 각주 수 표와 출처">
<img src="public/screenshots/footnotes-390.png" width="200" alt="AI 출입 명부. 막아 둔 글이 각주에 실린 쪽수를 붉게 적고, 질문 하나의 각주 네 줄 가운데 막힌 곳을 눌러 맞히는 표가 있다">
<img src="public/screenshots/preview-390.png" width="200" alt="이 줄을 올리면 화면. 막을 봇을 고르는 칸과 robots.txt 두 줄, 그 아래 막은 봇의 각주에 붙는 막았는데 실림 도장">
<img src="public/screenshots/gate-390.png" width="200" alt="답 검문소. AI가 실제로 한 답의 예시를 누르면 출처 가운데 그 AI의 검색 봇에게 닫아 둔 글에 덧문이 내려온다">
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

- 첫 화면에서 스크롤 없이 내 주소를 넣고 건물의 방문객을 바꿔 볼 수 있습니다. 손님 질문은 입력창 바로 아래 "새 각주 N개, 날짜" 칸에서 맡깁니다.
- 점검 결과는 측정 주와 도메인, 각주에 실린 횟수, 판정 도장, 네 문, 지금 할 일 순서이고 근거는 접혀 있습니다. 각주에 실린 사이트는 실린 횟수를 32px 도장색으로 크게 적습니다. 달력 구독은 할 일 뒤에 있습니다.
- 다시 온 사람에게는 지난번 주소가 맨 위에 보입니다. 누르면 다시 점검해 문 네 개와 새 각주를 견줍니다. 기록은 이 브라우저에만 있습니다.
- 네 문과 AI별 값은 좁은 화면에서도 나란히 두어 견줄 수 있게 했습니다.
- 방문객을 바꾸는 기능은 라디오 단추와 CSS만으로 만들었습니다. 수치 문장은 서버 HTML에 있고 건물은 화면 낭독기에 한 문장으로 읽힙니다. 움직임 줄이기 설정에서는 덧문이 바로 바뀝니다.

## 검색에 열리는 주소

질문, 분야, 브랜드, 측정 주마다 주소가 따로 있고 서버가 만든 HTML에 제목과 본문이 들어 있습니다. 2026-12-29 배포본의 [sitemap.xml](https://ai-readable-site-check.vercel.app/sitemap.xml)은 235개 주소이고 title과 description, canonical, og:image가 주소마다 다릅니다. 주소 목록은 `src/app/sitemap.ts`, 크롤러 허용 규칙은 `src/app/robots.ts`, 공유 그림은 `opengraph-image.tsx`와 `src/app/card`가 만듭니다. 235개 주소 어디에도 noindex가 없고 질문과 분야 화면은 빌드할 때, 브랜드 화면은 처음 방문할 때 서버에서 HTML을 만듭니다.

| 주소 | 수 | 열어 보기 | title을 만드는 코드 |
|---|---|---|---|
| `/footnotes/{질문}` | 42 | [유아 책상 의자](https://ai-readable-site-check.vercel.app/footnotes/baby-nursery-best-kids-desk-chair) | `src/app/footnotes/[slug]/page.tsx` |
| `/footnotes/week/{주}` | 4 | [12월 27일 주](https://ai-readable-site-check.vercel.app/footnotes/week/2026-12-27) | `src/app/footnotes/week/[week]/page.tsx` |
| `/category/{분야}` | 8 | [패션 잡화](https://ai-readable-site-check.vercel.app/category/products-fashion-accessories) | `src/app/category/[key]/page.tsx` |
| `/brand/{브랜드}` | 165 | [Patagonia](https://ai-readable-site-check.vercel.app/brand/patagonia-2) | `src/app/brand/[slug]/page.tsx` |
| 고정 화면 | 16 | [차단 확인](https://ai-readable-site-check.vercel.app/check), [생성기](https://ai-readable-site-check.vercel.app/generate), [답 검문소](https://ai-readable-site-check.vercel.app/gate) | `src/lib/page-meta.ts` |

[robots.txt](https://ai-readable-site-check.vercel.app/robots.txt)는 GPTBot, ClaudeBot 같은 AI 크롤러를 이름으로 허용하고 [llms.txt](https://ai-readable-site-check.vercel.app/llms.txt)에 주요 주소를 적었습니다.

## 블로그를 쓰는 사람에게

2026-12-06부터 4주 동안 Claude, GPT, Gemini의 답 504개에 네이버 블로그 각주는 0개였고 검색창 AI는 979개를 달았습니다.

네이버 블로그나 티스토리 주소를 점검하면 robots.txt 고치기 안내 대신 [AI별 각주 수](src/components/PlatformRecord.tsx)가 나옵니다. 글쓴이가 고칠 수 없는 파일이라서입니다. 12월 6일부터 4주 동안 티스토리는 Claude와 GPT 답에 0번, Gemini 답에 131번 실렸습니다. 각주가 적은 이유는 이 자료로 알 수 없습니다.

## 올리기 전에 한 벌 더 (/write)

Claude와 GPT가 12월 13일부터 3주 동안 단 각주 1,035건 가운데 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램 각주는 9건이었습니다. 답 하나에서 같은 주소는 한 번만 셌고 왜 적은지는 이 자료로 알 수 없습니다(`scripts/write-titles.mjs`).

블로그에 올리려던 글을 붙여 넣고 손님이 물을 만한 질문을 고르면, 그 질문에서 Claude와 GPT가 각주로 단 글 제목과 GenRank.com 질문 링크가 나옵니다. 제목을 적고 "한 벌 만들기"를 누르면 홈페이지에 올릴 HTML 파일과 검색용 봇에게 문을 여는 robots.txt 줄이 나옵니다. 글이 열릴 주소까지 적으면 sitemap 줄도 나옵니다. 파일은 휴대폰 공유로 담당자에게 보내거나 저장합니다. 모두 브라우저 안에서 만들고 글은 서버로 보내지 않습니다. 붙여 넣은 태그와 따옴표는 글자로만 남기며 `write.test.ts`가 확인합니다. 올린다고 AI 답에 실린다는 보장은 없습니다.

## 다시 여는 이유

AI 답의 각주는 주마다 바뀝니다. 2026-12-27 주 건물의 765쪽 가운데 12-20 주에도 각주였던 것은 291쪽입니다. 그래서 사이트를 점검하면 "매주 결과를 내 달력에 받기" 단추가 나옵니다. `/watch/{도메인}`은 그 사이트가 이번 주 각주에 몇 번 실렸고 그중 막아 둔 글이 몇 번인지를 달력 일정으로 내주는 구독 주소입니다. 주간 작업이 새 측정 주를 반영하면 같은 주소에 새 일정이 담겨, 화면을 열지 않아도 휴대폰 달력에서 보게 됩니다. 로그인과 개인 정보는 필요 없고 남의 사이트를 새로 부르지 않습니다(`src/lib/footnotes/calendar.ts`, `calendar.test.ts`).

## 예보 장부

적은 때는 커밋 날짜로 확인합니다. 지난 세 번은 30%, 29%, 31%였습니다(뒤에 센 값, `node scripts/forecast-past.mjs`). 질문이나 AI가 바뀌어 견줄 수 없으면 채점하지 못했다고 적습니다.

채점한 뒤에도 장부는 이어집니다. 새 주를 채점하는 실행이 그다음 주 범위를 바로 적고, 지난 예보는 맞았든 틀렸든 채점을 못 했든 [예보 장부](https://ai-readable-site-check.vercel.app/about#forecast)에 남깁니다. 범위는 사람이 고르지 않고 마지막으로 잰 값에서 3을 빼고 더합니다(`scripts/forecast.mjs`). 지난 값을 따라가는 쉬운 예보라서 적중이 이어져도 앞일을 잘 맞힌다는 뜻은 아닙니다.

## 화면에서 할 수 있는 일

- [또 그 자리](https://ai-readable-site-check.vercel.app/again)의 4주 돌려 보기에서 주를 고르면 그 주에 막은 글이 달린 곳에 덧문이 내려옵니다. 4주 이상 이어서 막은 글이 달린 질문과 AI의 짝은 주마다 네 칸으로 보여 주고, 막은 글을 단 적 있는 곳의 전체 표도 접어 두었습니다.
- [분실물 보관소](https://ai-readable-site-check.vercel.app/lost)는 한 주 만에 각주에서 빠진 글을 맡아 두고 주소로 찾게 합니다.
- 점검 결과는 네 칸 글로 복사하고, 닫힌 곳이 있으면 담당자에게 보낼 글도 만듭니다. 방금 점검한 robots.txt는 시험대에 불러옵니다.
- 새 측정 주는 [RSS](https://ai-readable-site-check.vercel.app/feed.xml)로 받을 수 있습니다.
- [내 책장](https://ai-readable-site-check.vercel.app/shelf)에서 자주 보는 곳을 고르면 네 AI의 검색 봇에게 닫아 둔 글이 있는 곳에 덧문이 내려옵니다. 저장한 2026-12-27 주 자료만 씁니다.
- [답 검문소](https://ai-readable-site-check.vercel.app/gate)에 AI 답을 복사해 붙이면 출처 가운데 그 AI의 검색 봇에게 "오지 말라"고 적어 둔 글에 덧문이 내려옵니다. 답의 글은 브라우저에 남고 서버에는 주소만 보냅니다. 예시 답 셋을 눌러 바로 볼 수 있습니다.
- [같은 글, 다른 1위](https://ai-readable-site-check.vercel.app/same)는 같은 글을 각주로 단 AI들이 맨 앞에 부른 이름을 칸마다 열어 봅니다.
- [1위에 불 켜기](https://ai-readable-site-check.vercel.app/first)는 믿는 곳을 누르면 그 이름을 맨 앞에 부른 답에 불이 켜집니다.
- 홈에서 건물 아래를 펼치면 그 답이 나온 GenRank.com 질문 10개와 분야별 GenRank.com 순위 14곳이 링크로 나옵니다. 건물 아래에는 닫힌 창 가운데 지난주 각주에 없던 글이 몇 개인지(2026-12-27 주에는 59개 중 42개)와 이번 주 실제 사례 하나를 적습니다(`src/components/BuildingHero.tsx`).
- [첫 화면](https://ai-readable-site-check.vercel.app)의 건물에서 창 하나는 가장 최근에 받은 주의 AI 답에 각주로 달린 글 하나이고 층은 질문 분야 14개입니다. 어두운 벽에 열린 창은 노랗게 켜져 있고, 처음에는 검색용 봇 네 가지 중 하나라도 막힌 창에 붉은 덧문이 보입니다. 2026-12-27 주에는 59개였고 방문객을 구글로 바꾸면 2개, Claude로 바꾸면 56개였습니다. 닫힌 창을 누르면 robots.txt의 그 줄과 GenRank 질문 링크, 그 글이 어느 주에 어느 AI의 각주에 꽂혔는지 적은 대출 카드가 펴집니다.
- 건물 아래의 "지난주 창만 남기기"를 누르면 앞 주에도 각주였던 창만 켜지고 나머지는 꺼집니다. 2026-12-27 주에는 765쪽 가운데 291쪽이었습니다. 어느 AI가 달았는지와 질문은 가리지 않고 주소만 견줍니다. 표시는 `src/lib/footnotes/building.ts`의 `prev`이고 `footnotes-building.test.ts`가 확인합니다.
- 첫 화면 아래에서는 지난 3주의 실제 값(2026-12-27 주까지는 12, 14, 12개)을 보고 다음 주에 막힌 글을 각주로 든 답이 몇 개일지 맞힙니다. 고른 값은 브라우저에만 남고, 그 주 자료를 반영하면 맞았는지 알려 줍니다(`src/components/WeekGuess.tsx`).
- 900px보다 넓은 화면에서는 입력창과 건물이 두 단으로 놓입니다.
- 내 도메인을 점검하면 옥상에 내 창이 붙고, 이번 주 각주에 몇 번 실렸는지와 고칠 파일을 알려 줍니다.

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

각주가 한 주 사이에 얼마나 바뀌는지도 세어 봤습니다. 두 주 모두 각주가 있는 답만 세면 2026-12-27 주 각주 1,321개 가운데 일주일 전 같은 AI의 같은 질문에도 있던 주소는 446개(34%)였습니다. 새 주 각주를 분모로 거꾸로 센 값이라 위의 30%, 29%, 31%와 다릅니다. 다만 이 가운데 물을 때마다 달라져서 생긴 차이가 얼마인지는 가려내지 못했습니다.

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

- 네 문은 Claude, GPT, 구글, 네이버의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것입니다.
- `/check`와 `/footnotes` 아래의 "robots.txt 붙여 넣어 보기"는 붙여 넣은 파일의 네 문을 브라우저 안에서 판정합니다. 외부 요청은 없습니다.
- 주별 명부는 2026년 12월 6일 주부터 받은 주를 견줍니다. 갱신 때는 최근 3주를 새로 읽은 robots.txt로 다시 판정하고 그보다 앞선 주는 예전 판정을 그대로 둡니다. 새 주는 주간 작업(`node scripts/footnotes.mjs --weekly`)이 올립니다.
- 수집은 `scripts/footnotes.mjs`(남의 사이트에서는 robots.txt만 읽음), 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`과 `door-weeks.json`입니다.

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 원문 링크 위치, 디자인 선택, 화면, 점수 계산, API 호출 방식, 보안, 테스트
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
