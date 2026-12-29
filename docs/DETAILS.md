# 자세한 설명

README에서 옮긴 긴 설명입니다.

## 실행과 주소 설정

```bash
npm ci          # package-lock.json 기준 설치
npm run dev        # http://localhost:3000
npm run build && npm start   # 빌드 결과 확인, 키가 없으면 저장본으로 동작
npm run typecheck
npm test           # 단위 테스트 (node:test, 추가 의존성 없음, Node 22.18 이상)
```

canonical, sitemap, OG, llms.txt에 쓰는 주소는 `NEXT_PUBLIC_SITE_URL`을 먼저 보고, 없으면 Vercel이 주는 `VERCEL_PROJECT_PRODUCTION_URL`과 `VERCEL_URL`을 차례로 확인합니다. 모두 없으면 `http://localhost:3000`입니다. Vercel에서는 자동으로 잡히지만 커스텀 도메인을 쓴다면 `NEXT_PUBLIC_SITE_URL=https://내도메인`을 설정하세요. 공개돼도 괜찮은 값입니다. 아무것도 없을 때 로컬 빌드는 경고만 내지만, Vercel과 CI 빌드는 localhost 주소가 박히지 않도록 실패하게 했습니다.

배포한 뒤에는 `curl -s https://내도메인/sitemap.xml | head`로 도메인이 맞는지 보고, `/robots.txt`에 AI 크롤러 허용 규칙이 있는지 확인하세요.

## GenRank 호출 방식

화면에 맞게 바꾸는 코드는 `src/lib/live.ts`입니다.

갱신 주기는 다음과 같습니다.

- 카테고리 순위와 `/runs`는 ISR 6시간
- 브랜드 `overview`는 첫 방문 뒤 24시간
- 도메인 검색(`/api/check`)은 도메인당 24시간 메모리 캐시
- 인용 출처 집계 스크립트는 손으로 돌립니다

키는 서버 환경변수 `GENRANK_API_KEY`에서만 읽고 브라우저 번들이나 로그, 응답에 넣지 않습니다. 모든 요청에는 `Authorization: Bearer`와 `language=ko`를 붙이며 8초 제한과 ETag/304, 429의 `Retry-After`를 처리합니다. 남은 쿼터(`X-Quota-Remaining`)가 기준 아래로 내려가면 호출을 멈추고 저장본을 씁니다. 기준은 기본 150이고 일 한도가 작은 키는 15%입니다. 인스턴스마다 분당 20회로도 제한합니다.

키가 없거나 호출이 실패한 화면에는 각 표 아래에 `GenRank.com에서 읽음`과 측정 주, 또는 `저장해 둔 값`과 이유가 표시됩니다. 로컬에서 모의 서버로 시험할 때는 `GENRANK_API_BASE=http://127.0.0.1:포트/api/v2`를 쓸 수 있는데, 공식 주소와 로컬 주소만 받습니다. 빌드할 때는 쿼터를 아끼려고 순위와 runs만 약 20번 읽고, 브랜드 overview와 도메인 검색은 첫 방문 때 읽습니다.

## 흔한 AI 디자인을 피한 점

디자인 값은 모두 `src/app/globals.css`의 `:root`에 있습니다. 바탕과 글은 `--paper #F6F2EA`와 `--ink #1B1A17`, 강조색은 `--stamp #B42318`이고 상태색은 `--ok #1F6B4A`와 `--warn #8A5A00`, 링크색은 `--info #1F4E79`입니다. 여백은 `--s1`부터 `--s6`까지 4, 8, 16, 24, 40, 64px이며 누르는 영역은 `--hit 44px`입니다. 글꼴은 Pretendard이고 제목 `clamp(28px,7vw,40px)`(홈 제목은 `clamp(21px,5.6vw,30px)`, 900px 이상 40px), 본문 16px, 보조 13.5px의 세 단계가 기본이고 표와 표식은 더 작게 씁니다. 정보 순서는 홈에서 수치 문장, 예보 한 줄, 입력창, 각주 건물 순이고, 결과에서 판정 도장, 네 문, 지금 할 일, 근거 순이고 점검표는 접혀 있습니다.

| 피한 것 | 이 앱의 선택 | 확인할 곳 |
|---|---|---|
| 보라와 파랑 그라데이션 배경 | 종이색 바탕에 검정 잉크를 쓰고 강조색은 붉은 도장색 하나입니다. 그라데이션 함수는 로딩 자리표시와 선택 상자 화살표, 막대 눈금, 덧문 가로줄 무늬에만 씁니다. | `public/screenshots/home-390.png` |
| 이모지 아이콘 | 그림 이모지를 하나도 쓰지 않았습니다. 상태는 열림, 주의, 막힘이라는 글자와 ○ ✕ 도장 모양으로 보여 줍니다. | `public/screenshots/result-390.png` |
| 왼쪽에 색 띠가 붙은 카드 | 결과는 카드 대신 가는 실선으로 나눈 목록이고 "지금 할 일" 한 칸만 강조합니다. | 같은 화면 |
| 똑같은 카드 격자 | 순위는 번호가 붙은 목록으로, 비교는 표로 만들었습니다. 타일은 카테고리 목록에만 씁니다. | `src/app/category/[key]/page.tsx` |
| 유리 효과와 큰 그림자 | `backdrop-filter`가 없고 퍼지는 그림자도 없습니다. `box-shadow`는 입력 포커스 링과 고른 줄의 안쪽 선, 로고 원에만 씁니다. | `src/app/globals.css` |

화면의 모양은 세 가지에서 왔습니다. 각주 하나는 창 하나(홈의 건물), 봇 하나를 들이는지는 문 하나(Claude, GPT, 구글, 네이버), 판정은 서류에 찍는 도장입니다. 그래서 배경은 종이색이고 상자 대신 가는 선으로 나눕니다.

**색.** 흰 화면 대신 종이색 `#F6F2EA` 에 검정 `#1B1A17` 로 씁니다. 각주가 달린 글을 읽는 서비스라 문서처럼 보이게 했습니다. 단추와 강조 수치는 도장색 `#B42318`, 링크는 남색 `#1F4E79` 입니다. 종이색 위 대비는 본문 15.6, 보조 글 `#5A5448` 6.7, 도장색 5.9, 링크 7.8 입니다. 건물은 벽 `#1B1A17`, 열린 창 `#E9B949`, 덧문 `#E8452F` 세 색이고 덧문은 색 말고 가로줄 무늬로도 구분합니다. 어두운 화면에서는 바탕 `#14130F`, 글 `#EDE8DC`, 도장색 `#FF8F7A` 로 바뀝니다.

**여백.** 4, 8, 16, 24, 40, 64px 여섯 단계(`--s1`~`--s6`)가 기본입니다. 휴대폰 좌우 여백은 16px, 큰 덩어리 사이는 40px 이고 상자를 겹치는 대신 1px 선으로 나눕니다. 누르는 곳은 44px 이상(`--hit`), 휴대폰 주소 입력칸과 확인 단추는 52px 이상입니다.

**글꼴.** Pretendard 를 서비스 서버에서 직접 내려보냅니다. 본문은 16px 에 줄 간격 1.65, 보조 글은 13.5px 가 기본입니다. 표와 도장처럼 좁은 곳은 11px 부터 15px 까지 쓰고 제목과 큰 수만 따로 키웁니다. 홈 제목은 `clamp(21px,5.6vw,30px)`(900px 이상은 40px), 다른 화면 제목은 `clamp(28px,7vw,40px)` 입니다. 한글은 낱말 단위로 줄을 바꾸고(`word-break: keep-all`) 숫자는 폭이 같은 숫자(`tabular-nums`)를 써서 비교할 때 자리가 흔들리지 않습니다.

## 핵심 발견과 화면

> AI가 가장 많이 인용하는 국내 사이트 100곳 가운데 robots.txt를 확인한 곳은 92곳입니다. 그중 34곳(37%, 95% 신뢰구간 28~47%)이 GPTBot, ClaudeBot, Google-Extended, PerplexityBot 중 하나 이상을 robots.txt로 막았습니다. 학습용 봇만 막은 곳도 들어 있고 학습용 차단은 검색 인용을 막지 않으므로, 막아 두었는데도 인용됐다는 뜻은 아닙니다. 인용 횟수로 가중하면 56%이고, 네이버 계열을 빼면 32%입니다. 순위는 2026-12-20 주 집계이고 2026-12-22에 직접 확인했습니다. 출처는 [GenRank.com](https://www.genrank.com)입니다.

이 수치는 `data/derived/stats.json`에 저장해 둔 조사 값이고 `data/FINDINGS.md`에 요약이 있습니다. 주간 갱신은 각주 자료만 새로 받으며 이 조사는 다시 하지 않습니다.

| 홈에서 주소를 넣는 화면 | 이 사이트를 점검한 열람 허가증 | 크롤러마다 허용하고 막는 비율 |
|:---:|:---:|:---:|
| <img src="../public/screenshots/home-390.png" width="250" alt="휴대폰 홈 화면. AI가 자기 봇에게 닫힌 글을 각주로 달았다는 제목 아래에 주소 입력창과 각주 건물이 있다"> | <img src="../public/screenshots/check-390.png" width="250" alt="이 사이트를 점검한 결과. 열람 허가 100점 허가증 안에 네 문이 열려 있다"> | <img src="../public/screenshots/crawlers-390.png" width="250" alt="GPTBot과 ClaudeBot 같은 AI 크롤러별로 허용한 곳과 막은 곳을 센 목록"> |

| robots.txt와 llms.txt 만들기 | 카테고리별 AI 추천 순위와 사이트 준비도 |
|:---:|:---:|
| <img src="../public/screenshots/generate-390.png" width="250" alt="사이트 정보를 적고 허용할 AI 크롤러를 고르는 파일 만들기 화면"> | <img src="../public/screenshots/category-390.png" width="250" alt="패션 잡화 카테고리에서 AI 추천 순위와 열림 표시 수를 점으로 그린 그림"> |

위 그림은 2026-12-23부터 29일 사이에 휴대폰 폭 390px에서 Playwright로 찍었습니다.

<img src="../public/screenshots/footnotes-390.png" width="250" alt="AI 출입 명부. 검색 봇을 막은 각주가 몇 번인지 눌러 맞혀 보는 화면">

써 보는 것은 홈 한 곳이면 됩니다. 도메인을 입력하거나 예시의 “GenRank” 단추를 누르면 점수와 AI 크롤러 9종 판정이 나옵니다. GenRank 브랜드라면 같은 카테고리의 AI 추천 상위 10곳과 준비도를 비교해 주고, 이어서 robots.txt와 llms.txt 수정안을 복사할 수 있습니다. 결과는 공유 카드가 붙은 링크로 보낼 수 있고, 지난번 대비 변화를 확인하거나 한 달 뒤 재점검 일정(`.ics`)을 받을 수도 있습니다.

주요 요소에는 `data-testid`를 붙였습니다(`domain-input`, `example-domain`, `check-submit`, `check-result`, `compare-card`, `copy-robots-txt`, `share-link`).

### 첫 화면 배치와 건물 조작

- 첫 화면에서 스크롤 없이 내 주소를 넣고 건물의 방문객을 바꿔 볼 수 있습니다. 손님 질문은 입력창 바로 아래 "새 각주 N개, 날짜" 칸에서 맡깁니다.
- 점검 결과는 측정 주와 도메인, 각주에 실린 횟수, 판정 도장, 네 문, 지금 할 일 순서이고 근거는 접혀 있습니다. 각주에 실린 사이트는 실린 횟수를 32px 도장색으로 크게 적습니다. 달력 구독은 할 일 뒤에 있습니다.
- 다시 온 사람에게는 지난번 주소가 맨 위에 보입니다. 누르면 다시 점검해 문 네 개와 새 각주를 견줍니다. 기록은 이 브라우저에만 있습니다.
- 네 문과 AI별 값은 좁은 화면에서도 나란히 두어 견줄 수 있게 했습니다.
- 방문객을 바꾸는 기능은 라디오 단추와 CSS만으로 만들었습니다. 수치 문장은 서버 HTML에 있고 건물은 화면 낭독기에 한 문장으로 읽힙니다. 움직임 줄이기 설정에서는 덧문이 바로 바뀝니다.
- [첫 화면](https://ai-readable-site-check.vercel.app)의 건물에서 창 하나는 가장 최근에 받은 주의 AI 답에 각주로 달린 글 하나이고 층은 질문 분야 14개입니다. 어두운 벽에 열린 창은 노랗게 켜져 있고, 처음에는 검색용 봇 네 가지 중 하나라도 막힌 창에 붉은 덧문이 보입니다. 2026-12-27 주에는 59개였고 방문객을 구글로 바꾸면 2개, Claude로 바꾸면 56개였습니다. 닫힌 창을 누르면 robots.txt의 그 줄과 GenRank 질문 링크, 그 글이 어느 주에 어느 AI의 각주에 꽂혔는지 적은 대출 카드가 펴집니다.
- 건물 아래의 "지난주 창만 남기기"를 누르면 앞 주에도 각주였던 창만 켜지고 나머지는 꺼집니다. 2026-12-27 주에는 765쪽 가운데 291쪽이었습니다. 어느 AI가 달았는지와 질문은 가리지 않고 주소만 견줍니다. 표시는 `src/lib/footnotes/building.ts`의 `prev`이고 `footnotes-building.test.ts`가 확인합니다.
- 첫 화면 아래에서는 지난 3주의 실제 값(2026-12-27 주까지는 12, 14, 12개)을 보고 다음 주에 막힌 글을 각주로 든 답이 몇 개일지 맞힙니다. 고른 값은 브라우저에만 남고, 그 주 자료를 반영하면 맞았는지 알려 줍니다(`src/components/WeekGuess.tsx`).
- 900px보다 넓은 화면에서는 입력창과 건물이 두 단으로 놓입니다.
- 내 도메인을 점검하면 옥상에 내 창이 붙고, 이번 주 각주에 몇 번 실렸는지와 고칠 파일을 알려 줍니다.

### 화면 바로가기

- 첫 화면의 창 하나가 AI가 각주로 든 글 하나입니다. 봇을 고르면 그 봇에게 닫힌 창에 덧문이 내려옵니다.
- [내 주소 점검][check]: 각주에 실린 횟수와 봇별 열림을 보고 고칠 robots.txt와 llms.txt를 받습니다.
- [답 검문][gate]: 받은 AI 답을 붙이면 그 AI에게 오지 말라고 적어 둔 출처에 덧문이 내려옵니다. 답의 글은 브라우저에 남고 서버에는 주소만 갑니다.
- 지난 기록: [막아 둔 글의 명부][footnotes], [4주째 이어진 자리][again], [4주 개근][kept], [빠진 각주의 분실물][lost]
- 같은 글, 다른 결론: [같은 글을 달고도 1위가 갈린 질문][same]을 펴 보고, [믿는 곳이 몇 번 1위였는지][first] 켜 봅니다.
- 글 올리는 사람: [내 책장][shelf]에서 자주 보는 곳의 출입을 보고, [올리기 전에 한 벌 더][write]로 홈페이지용 파일을 만듭니다.
- 코드만 쓰려면 [가져다 쓸 코드](../README.md#가져다-쓸-수-있는-코드)를 보세요.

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


## 모바일 화면 (390px)

| 홈 | 점검 결과 | 올리기 전에 한 벌 더 |
|---|---|---|
| ![홈 390px](../public/screenshots/home-390.png) | ![결과 390px](../public/screenshots/result-390.png) | ![한 벌 더 390px](../public/screenshots/write-390.png) |

640px 이하의 좁은 화면에서는 점검이 끝나면 점수와 판정이 담긴 결과 도장이 맨 위에 오도록 자동으로 스크롤합니다.

44px 터치 영역과 화면 순서 같은 규칙은 [DESIGN.md](../DESIGN.md)에 있습니다.

첫 화면을 글로 옮기면 이렇습니다(2026-12-27 주 값).

```text
AI가 자기 봇에게 오지 말라고 적은 글을 각주로 달았어요
12월 27일 주 답 252개 중 12개가 그랬어요. 읽었다는 뜻은 아니에요. GenRank.com 원문
예보. 12월 27일 주 각주 28~34%가 다음 주 같은 답에도 남을 거예요. 1월 5일 채점. 맞을까요? 네 아니요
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

티스토리 점검 결과와 robots.txt 한 줄의 영향 미리 보기입니다.

<p>
<img src="../public/screenshots/blog-390.png" width="200" alt="티스토리 점검 결과. AI 여섯 곳을 실림과 없음으로 나눈 여섯 칸 아래에 AI별 각주 수 표와 출처">
<img src="../public/screenshots/preview-390.png" width="200" alt="이 줄을 올리면 화면. 막을 봇을 고르는 칸과 robots.txt 두 줄, 그 아래 막은 봇의 각주에 붙는 막았는데 실림 도장">
</p>

## 페이지별 title, description, og:image

배포본과 같은 빌드에서 읽은 값입니다. 모든 페이지에 canonical이 있고, `npm run test:meta`가 title과 description, og:image가 겹치지 않는지 검사합니다.

| 페이지 | title | description 길이 | og:image |
|---|---|---|---|
| `/` | AI가 자기 봇에게 오지 말라고 적은 글을 각주로 달았어요 | 139자 | `opengraph-image` |
| `/check` | AI 크롤러 차단 확인: 내 사이트의 GPTBot과 ClaudeBot 점검 | 126자 | `/card/check` |
| `/generate` | llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기 | 110자 | `/card/generate` |
| `/crawlers` | AI 크롤러별 허용과 차단 현황, GPTBot과 ClaudeBot 표본 집계 | 120자 | `/card/crawlers` |
| `/categories` | 카테고리별 AI 크롤러 열림 점수, 상위권과 하위권 비교 | 89자 | `/card/categories` |
| `/about` | 방법과 표본, 한계 | 62자 | `/card/about` |
| `/category/[key]` | `{카테고리} AI 추천 브랜드 N곳, AI 크롤러에 열려 있을까` | 약 110자 | 페이지별 `opengraph-image` |
| `/brand/[slug]` | `{브랜드} AI 추천 {카테고리} {순위}위, 사이트는 AI에 열려 있을까` | 약 90자 | 페이지별 `opengraph-image` |

### 결과가 없거나 실패했을 때의 말

| 상황 | 화면에 나오는 말 |
|---|---|
| 카테고리 검색 결과 없음 | ‘검색어’에 맞는 카테고리가 없어요. 검색어를 줄이거나 필터를 풀어 보세요. |
| 브랜드 인용 기록 0건 | 이 브랜드를 AI 답변이 인용한 출처 기록이 아직 0건이에요. 새로 쌓이면 이 자리에 나와요. |
| 순위 표본 0곳 | 이번 주 이 카테고리의 순위 표본이 0곳이에요. 새 주 측정이 반영되면 채워져요. |
| 데이터를 못 받음 | 카테고리 데이터를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요. |

## GenRank 원문 링크는 어디에 있나

숫자나 행 바로 옆에 해당 GenRank 페이지 링크를 서버가 만든 HTML에 직접 넣었습니다. 링크 글자는 "원문: GenRank.com 쇼핑 앱 순위" 같은 모양입니다.

| 화면 | 링크 위치 | 대상 |
|---|---|---|
| 홈 | 제목 아래 '답 252개 중' 문장, 건물 아래 질문 목록, 창 수 문장 옆, 건물 아래 분야 목록 | `/ko-kr/q/{slug}` 10곳, `/ko-kr/c/{key}` 14곳, `/ko-kr/sources` |
| `/check` | 요약의 GenRank 순위와 인용 줄, 비교표 아래, GenRank 정보 블록 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/categories` | 카테고리 타일마다 | `/ko-kr/c/{key}` |
| `/category/[key]` | 브랜드 행마다, 그리고 표 아래 | `/ko-kr/e/{slug}`, `/ko-kr/c/{key}` |
| `/brand/[slug]` | 읽기 결과와 카테고리 순위 블록 아래 | `/ko-kr/e/{slug}` |
| `/crawlers` | 인용 출처 행과 표 아래(브랜드로 확인된 행은 브랜드 원문) | `/ko-kr/sources`, `/ko-kr/e/{slug}` |

화면에서 실제로 열리는 주소의 예입니다. 홈을 열면 첫 HTML에 이 링크들이 그대로 들어 있습니다.

- https://www.genrank.com/ko-kr/c/products-fashion-accessories
- https://www.genrank.com/ko-kr/c/products-fashion-bags
- https://www.genrank.com/ko-kr/c/services-professional-it
- https://www.genrank.com/ko-kr/sources

## AI 봇이 보는 내 페이지

점검 결과의 "AI 봇이 보는 내 홈페이지" 칸은 JavaScript를 실행하지 않고 HTML만 읽으면 어떤 글자가 남는지 보여 줍니다. 사람이 보는 화면과 견주어 보라는 뜻이며 코드는 `src/lib/bot-view.ts`에 있습니다.

서버는 GPTBot을 흉내 낸 요청을 한 번 보내 홈페이지 HTML을 받습니다. 요청에는 `GenRankCheck-Simulation` 표시가 붙고, SSRF 방어가 있는 `safeGet`을 거치며, 본문 200KB와 총 6초를 넘지 않습니다. 받은 HTML에서 제목, meta description, h1~h3, 본문 앞 300자, 링크 수, JSON-LD 개수, noscript 글자, 스크립트 비율, 읽히는 글자 수를 뽑고 내용은 저장하지 않습니다. 시뮬레이션을 끄면(`probe=0`) 이 요청도 보내지 않습니다. 공유 카드(`/api/og`)는 링크에 `probe=1`이 있을 때만 요청을 보내고, 없으면 글자 수 줄을 빼고 그립니다.

판정은 단정하지 않고 근거 수치와 함께 의심만 알립니다. 읽히는 글자가 50자보다 적으면 "AI 봇에게 비어 보이는 사이트일 수 있어요"라고 하고, 300자 미만인데 스크립트가 HTML의 절반 이상이거나 5개 이상이면 "JavaScript로만 그린 내용이 많을 수 있어요"라고 합니다. 이 기준은 이 앱이 정한 경험칙이라 외부 연구로 검증된 값은 아닙니다.

Vercel은 2024-12-17 글에서 당시 GPTBot, ClaudeBot, PerplexityBot 등은 JavaScript를 실행하지 않았고 Gemini와 AppleBot은 실행했다고 보고했습니다. 그때의 관측이라 지금은 다를 수 있으며, 이 앱은 봇별 현재 동작을 주장하지 않습니다.

읽히는 글자 수는 지난번 대비 비교와 공유 카드에도 들어갑니다. 추출과 판정, 닫히지 않은 태그나 거대한 입력의 처리 시간, 엔티티는 `src/lib/__tests__/bot-view.test.ts`에서 검사합니다.

## 점검 결과 읽는 법

홈이 막힌 것과 일부 경로만 허용한 것은 구분합니다. robots.txt에 `Disallow: /`가 있는 봇은 홈(/) 차단으로 판정하지만, 같은 그룹에 `Allow: /경로/`가 있으면 "일부 경로만 허용해요"라는 설명과 예시를 덧붙여 전부 막았다고 단정하지 않습니다. 허용 경로가 섞인 당근 robots.txt로 확인했고 `robots-parse.test.ts`와 `report.test.ts`에서 검사합니다.

체크리스트 항목을 펼치면 왜 중요하고 어떻게 고치는지(`src/lib/guide.ts`)와 원 응답을 볼 수 있습니다. 원 응답은 상태 코드, 콘텐츠 유형, 최종 호스트, 본문 앞 300자이며 저장하지 않습니다. 프롬프트 복사 버튼은 점검 요약과 고칠 파일 전문을 담은 지시문을 만들어 주므로 Claude Code나 Cursor 같은 코딩 도구에 붙여 넣으면 됩니다.

`/crawlers`의 주요 표에는 그 블록으로 바로 가는 링크를 복사하는 공유 버튼이 있습니다. 같은 카테고리에 비교할 표본이 3곳보다 적으면 평균을 내지 않고 비교할 수 있는 곳과 이유, 다음에 할 일을 보여 줍니다.

### 한계 (먼저 읽어 주세요)

표본의 크기는 이렇습니다. 브랜드를 635곳 조회했고 사이트가 저장된 곳은 165곳, 직접 확인한 곳은 156곳입니다. 인용 상위 100개 도메인 중에서는 92곳의 robots.txt를 확인했습니다. 일부 카테고리의 상위권만 본 것이라 대형 공식 사이트로 쏠려 있고 신뢰구간이 넓습니다. llms.txt 보유율은 직접 확인한 브랜드 사이트 기준인 46%(69/149곳) 하나만 대표값으로 씁니다. 42%와 48%는 순위 구간별 값입니다. robots.txt가 우리에게 막아 둔 파일은 요청하지 않았고 분모에서 뺐습니다.

상관은 인과가 아니며, robots.txt 차단이 학습이나 검색 이용의 허용 여부 또는 법적 효력을 뜻하지도 않습니다. 0~100점인 준비도 점수는 이 앱이 계산한 파생 지표이지 GenRank.com의 점수가 아닙니다. 자세한 내용은 `/about`에 있습니다.

### 배포 후 체크리스트

1. Vercel 기본 도메인에서는 `NEXT_PUBLIC_SITE_URL`이 없어도 `VERCEL_PROJECT_PRODUCTION_URL`을 대신 씁니다. 현재 배포도 이 방식입니다. 커스텀 도메인일 때만 `NEXT_PUBLIC_SITE_URL=https://내도메인`을 설정하세요. 둘 다 없으면 Vercel과 CI 빌드가 실패합니다.
2. `curl -s https://ai-readable-site-check.vercel.app/sitemap.xml | head`로 도메인이 맞는지 확인합니다. 내 배포라면 내 도메인을 넣으세요.
3. `https://내도메인/robots.txt`에 AI 크롤러 허용 규칙이 있는지, `/llms.txt`에 절대 주소 링크가 있는지 봅니다.
4. 푸터의 “이 서비스 자체 점검”이 100점(https)인지 확인합니다.
5. `/check?domain=내도메인`으로 자기 점검을 하고 공유 카드 미리보기를 확인합니다. 배포본은 100점입니다.

## 데이터 갱신

갱신은 두 층으로 나뉩니다.

화면 수치는 자동으로 바뀝니다. 배포된 서버가 ISR 주기마다 GenRank API를 다시 읽는데, 순위와 runs는 6시간이고 브랜드 overview는 24시간입니다(`src/lib/genrank-api.ts`의 `REVALIDATE`). 그래서 새 주 측정이 나오면 늦어도 6시간 안에 카테고리 순위와 측정 주가 바뀝니다. `vercel.json`은 필요 없지만 Vercel 환경변수에 `GENRANK_API_KEY`를 넣어야 활성화되며, 없으면 저장본으로 동작합니다.

인용 출처의 차단 비율 같은 분석 통계는 `scripts/sources.mjs`, `scripts/probe.mjs`, `scripts/analyze.mjs`로 손으로 수집하고 확인합니다. 각주 자료의 주간 갱신은 아래 작업이 맡습니다.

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

`scripts/`의 수집 스크립트는 분석용 표본을 만들려고 아래 경로를 따로 부릅니다. 화면을 그리는 서버 호출은 아래 “쓴 GenRank API 경로”에 있습니다.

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
| `/footnotes`, `/again` | 막은 글이 달린 각주의 명부와 4주째 이어진 자리 |
| `/kept`, `/lost` | 네 주 내내 달린 각주와 한 주 만에 빠진 각주 |
| `/same`, `/first` | 같은 글을 달고도 갈린 1위와, 믿는 곳이 1위였던 답 |
| `/gate`, `/shelf` | 받은 AI 답의 출처 검문과 자주 보는 곳의 출입 |
| `/write`, `/preview` | 홈페이지용 파일 만들기와 robots.txt 한 줄의 영향 미리 보기 |
| `/api/og?domain=` | 서버가 다시 점검해 그리는 공유 카드(PNG) |
| `/crawlers` | 크롤러별 허용과 차단 수, 출처 사이트 지도 |
| `/llms.txt`, `/llms-full.txt` | 절대 주소 링크를 담은 AI용 안내 파일 |
| `/sitemap.xml`, `/robots.txt` | 이 사이트도 AI에게 열려 있습니다. |

## AI 봇 이름으로 보내는 요청

점검할 때 서버는 입력한 도메인의 홈페이지(`/`)를 일반 브라우저와 GPTBot, ClaudeBot, OAI-SearchBot, PerplexityBot의 UA로 한 번씩 요청해 응답 코드만 읽고 본문은 버립니다. 별도로 GPTBot UA로 한 번 더 홈 HTML을 받아 AI 봇이 읽는 글자를 셉니다. 봇 이름을 붙인 요청은 robots.txt가 그 봇에게 홈을 허용할 때만 보내며, 막혀 있거나 robots.txt를 읽지 못하면 보내지 않습니다(`src/lib/ua-probe.ts`, `src/lib/robots-gate.ts`).

이 요청은 모두 시뮬레이션입니다. UA 끝에 `GenRankCheck-Simulation (+배포주소/about#ua-simulation)`을 붙이고, 입력창에 그 사실을 알리며 끌 수 있는 체크박스(`probe=0`)를 둡니다. 도메인당 분당 3회, 전체 분당 30회로 제한하고 24시간 캐시합니다.

Google-Extended는 별도 크롤러가 아니라 robots.txt 토큰이며 자체 User-Agent가 없다고 Google 문서(Google's common crawlers)가 밝히고 있습니다. 그래서 흉내 낼 수 없어 선언만 확인하고, 요청은 위의 네 봇 이름으로만 합니다.

robots.txt 판정은 RFC 9309를 따릅니다. 4xx면 접근 가능, 5xx면 전면 금지로 보고 500KiB까지 읽으며 가장 긴 규칙을 우선합니다. llms.txt는 H1과 링크 구조까지 검증합니다. 근거 문헌 26건은 `/about#research`에 있습니다.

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

`npm test`는 Node 내장 테스트 러너로 `src/lib/__tests__/*.test.ts` 316건을 실행합니다(2026-12-30 기준 315건 통과, 1건 건너뜀). 준비도 점수, robots 파서, 생성기 주입 방지, SSRF의 IP와 도메인 판정, 로컬 서버를 띄워 보는 리다이렉트와 크기 및 시간 상한, 호출 제한, 통계 함수 등을 검사합니다. `.github/workflows/ci.yml`은 push와 PR마다 `npm ci`, typecheck, test, build를 차례로 돌린 뒤 서버를 띄워 `test:meta`와 `test:mobile`을 돌립니다. 주간 갱신 작업이 올리는 커밋에는 CI가 돌지 않고 typecheck, test, build만 거칩니다.

`.github/workflows/refresh.yml`은 월요일과 화요일 12:00 KST에, 또는 수동으로 새 측정 주를 확인합니다. 새 주가 있으면 각주와 robots.txt를 다시 읽고 시험과 빌드를 통과할 때만 `data/derived`를 `main`에 커밋합니다. API 키는 저장소 secrets의 `GENRANK_API_KEY`를 쓰고 없으면 건너뜁니다. 2027-01-12부터 19일까지는 갱신을 멈춥니다.

## 각주가 한 주 사이에 바뀌는 정도

각주가 한 주 사이에 얼마나 바뀌는지도 세어 봤습니다. 두 주 모두 각주가 있는 답만 세면 2026-12-27 주 각주 1,321개 가운데 일주일 전 같은 AI의 같은 질문에도 있던 주소는 446개(34%)였습니다. 새 주 각주를 분모로 거꾸로 센 값이라 README 예보 장부의 30%, 29%, 31%와 다릅니다. 다만 이 가운데 물을 때마다 달라져서 생긴 차이가 얼마인지는 가려내지 못했습니다.

## AI 출입 명부가 판정하는 법

- 네 문은 Claude, GPT, 구글, 네이버의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것입니다.
- `/check`와 `/footnotes` 아래의 "robots.txt 붙여 넣어 보기"는 붙여 넣은 파일의 네 문을 브라우저 안에서 판정합니다. 외부 요청은 없습니다.
- 주별 명부는 2026년 12월 6일 주부터 받은 주를 견줍니다. 갱신 때는 최근 3주를 새로 읽은 robots.txt로 다시 판정하고 그보다 앞선 주는 예전 판정을 그대로 둡니다. 새 주는 주간 작업(`node scripts/footnotes.mjs --weekly`)이 올립니다.
- 수집은 `scripts/footnotes.mjs`(남의 사이트에서는 robots.txt만 읽음), 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`과 `door-weeks.json`입니다.

## 올리기 전에 한 벌 더의 동작

블로그에 올리려던 글을 붙여 넣고 손님이 물을 만한 질문을 고르면, 그 질문에서 Claude와 GPT가 각주로 단 글 제목과 GenRank.com 질문 링크가 나옵니다. 제목을 적고 "한 벌 만들기"를 누르면 홈페이지에 올릴 HTML 파일과 검색용 봇에게 문을 여는 robots.txt 줄이 나옵니다. 글이 열릴 주소까지 적으면 sitemap 줄도 나옵니다. 파일은 휴대폰 공유로 담당자에게 보내거나 저장합니다. 모두 브라우저 안에서 만들고 글은 서버로 보내지 않습니다. 붙여 넣은 태그와 따옴표는 글자로만 남기며 `write.test.ts`가 확인합니다. 올린다고 AI 답에 실린다는 보장은 없습니다.

## 예보를 잇는 법

채점한 뒤에도 장부는 이어집니다. 새 주를 채점하는 실행이 그다음 주 범위를 바로 적고, 지난 예보는 맞았든 틀렸든 채점을 못 했든 [예보 장부](https://ai-readable-site-check.vercel.app/about#forecast)에 남깁니다. 범위는 사람이 고르지 않고 마지막으로 잰 값에서 3을 빼고 더합니다(`scripts/forecast.mjs`). 지난 값을 따라가는 쉬운 예보라서 적중이 이어져도 앞일을 잘 맞힌다는 뜻은 아닙니다.

## 재방문과 공유

결과는 `/check?domain=…` 링크로 공유할 수 있고 공유 카드가 함께 붙습니다. 이 페이지는 `noindex`이며 요청할 때 렌더링됩니다. 점검 이력은 브라우저의 localStorage에만 저장하고, 다시 점검하면 점수와 크롤러 상태, llms.txt, sitemap이 지난번과 어떻게 달라졌는지 보여 줍니다. 한 달 뒤 재점검 일정은 `.ics` 파일로 받을 수 있습니다.

## 배지와 판정 한 줄

열람 허가 배지는 `GET /api/badge?domain=example.com`이 그리는 SVG이며 등급(열람 허가, 조건부 허가, 열람 불허, 보완 필요)과 점수를 담습니다. robots.txt, llms.txt, sitemap만 다시 읽고 AI 봇 흉내 요청은 보내지 않기 때문에, 서버가 봇을 거절하는지는 배지에 반영되지 않습니다. SSRF 방어는 `safeGet`을 그대로 쓰고 도메인당 분당 5회, IP당 30회로 제한하며 6시간 캐시합니다. HTML이나 마크다운 코드는 결과 화면의 ‘배지 붙이기’에서 복사합니다. 테스트는 `src/lib/__tests__/badge.test.ts`에 있습니다.

허가증 맨 위의 판정 한 줄(`src/lib/headline.ts`)은 홈 차단 여부 옆에 GenRank 인용 건수를 놓습니다. 실시간 4주 값이 있으면 그것을 쓰고 없으면 저장한 인용 상위 목록의 값을 씁니다. 상관을 관찰한 것일 뿐 인과를 말하지 않으며 점수 계산에는 영향이 없습니다.

홈 입력창 아래에는 이 브라우저에 저장된 기록을 바탕으로 이전 점수와 이번 점수를 보여 줍니다.

## 점수와 출처 표기

준비도 0~100점은 GenRank가 아니라 이 앱이 계산한 파생 지표이며 공식은 `/about`에 공개했습니다(`src/lib/readiness.ts`). 모든 데이터 블록 아래에는 `Source: GenRank.com`과 측정 주, GenRank 페이지 링크를 표시하고, 링크 경로 모양은 `src/lib/genrank.ts` 한 곳에서 관리합니다. 순위와의 상관은 인과가 아니며 특정 브랜드를 보증하지 않습니다.

## 쓴 GenRank API 경로

서버 코드(`src/lib/genrank-api.ts`)만 호출하고 키 `GENRANK_API_KEY`는 브라우저, 로그, 응답에 넣지 않습니다.

| 경로 | 용도 | 호출하는 곳 |
|---|---|---|
| `/runs` | 새 측정 주 확인과 다시 점검 알림 | `src/app/page.tsx` |
| `/entities/search?domain=` | 입력한 도메인의 브랜드와 인용 수 | `src/lib/live.ts`(`/check`, `/api/check`) |
| `/entities/{id}/overview` | 순위, 사이트 읽기, 인용 출처, 추세 | `src/lib/live.ts`, `src/lib/compare.ts` |
| `/categories/{key}/rankings` | 카테고리 순위와 비교 | `src/lib/live.ts`, `src/lib/compare.ts` |
| `/categories/{key}/questions`, `/questions/{slug}/results` | 출입 명부용 수집 | `scripts/footnotes.mjs` |
| `/categories/{key}/citations` | 분석용 수집(손으로 실행) | `scripts/sources.mjs` |

순위와 runs는 6시간, overview와 도메인 검색은 24시간마다 다시 읽습니다. 실패하면 `data/derived` 저장본을 쓰고 화면에 어느 쪽인지와 측정 주를 적습니다. GenRank 수치에는 출처 링크가 첫 HTML에 있습니다.

### 점검 결과에서 API 응답이 판정을 바꾸는 곳

열림 점수는 robots.txt와 llms.txt, sitemap을 직접 읽어 계산합니다(`src/lib/readiness.ts`). GenRank 응답은 그 점수를 바꾸지 않고 아래 판정을 정합니다. `/entities/search`와 `/overview`는 `src/lib/live.ts`가 읽고 `src/lib/check.ts`가 그 결과로 판정합니다.

| 결과 화면 | API 응답에 따라 달라지는 것 | 코드 |
|---|---|---|
| 맨 위 한 문장 | 인용 답 수가 있으면 "이만큼 인용된 사이트인데 막혀 있다"로, 없으면 다른 문장으로 바뀜 | `src/lib/headline.ts` |
| 브랜드 판정 | 등록된 브랜드인지, 순위가 몇 위인지 | `src/lib/verdict.ts` |
| 분야 비교 | 어느 분야의 상위 10곳과 견줄지 | `src/lib/compare.ts` |
| 각주에 실린 횟수 | 수집 때 저장한 `/questions/{slug}/results`의 각주(`data/derived/footnotes.json`)에서 그 도메인을 셈 | `src/lib/footnotes/mine.ts` |
| 0번일 때 | 어느 분야에서 실린 곳을 대신 보여 줄지 | `src/lib/footnotes/mine.ts` |

## 고친 robots.txt

점검 결과의 파일은 지금 쓰는 robots.txt를 살리고 AI 봇 묶음만 바꿉니다. 막아 두었던 경로는 새 묶음에 옮겨 적고, 의도를 고르지 않으면 학습용 봇은 건드리지 않습니다. 원문을 읽지 못하면 덧붙일 줄만 드립니다(`src/lib/robots-merge.ts`).

## 점검 결과에서 이어서 하는 일

'지금 할 일' 카드는 고친 파일을 펼쳐 보여 주며 서버가 첫 HTML에 그립니다. 버튼 코드는 `src/components/TodoActions.tsx`에 있습니다.

| 버튼 | 하는 일 |
|---|---|
| robots.txt 복사 또는 llms.txt 복사 | 파일 전문을 클립보드에 담습니다. |
| 다운로드 | 같은 내용을 파일로 저장합니다. |
| 코딩 도구용 프롬프트 복사 | 점검 요약과 고칠 파일을 담은 지시문을 만듭니다(`src/lib/guide.ts`). |

## 화면 근거

종이색 바탕에 붉은 도장색 하나를 쓰고, 색과 여백, 글꼴 토큰은 `src/app/globals.css`의 `:root`에 있습니다. 390px과 320px은 `src/lib/__tests__/mobile.check.mjs`가 잽니다.
