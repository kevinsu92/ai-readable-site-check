# AI에게 읽히는 사이트인가

[![CI](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kevinsu92/ai-readable-site-check/actions/workflows/ci.yml)

내 사이트 주소를 넣으면 AI 답의 각주에 내 글이 몇 번 실렸는지, 그 AI의 검색 봇에게 문이 열려 있는지 알려 줍니다. 홈페이지가 있는 쇼핑몰과 블로그 운영자가 새 글을 배포하기 전날 씁니다. 첫 화면에 주소를 적으면 AI가 각주로 단 글 765쪽의 창 가운데 내 글의 창만 불이 남습니다. 구글, 네이버, 유튜브, 레딧 글은 창에서 뺐습니다(Next.js, MIT).

**AI가 자기 검색 봇에게 오지 말라고 적어 둔 글을 답의 각주로 달았습니다.** 2026-12-27 주 답 252개 가운데 12개가 그랬습니다([사례 질문의 GenRank.com 원문](https://www.genrank.com/ko-kr/q/baby-nursery-best-kids-desk-chair)). 읽었다는 뜻은 아닙니다. 12개 가운데 일부는 [글이 아닌 상품 화면이나 연결 주소](#genrank-자료-원문-링크-측정-주-갱신)였습니다. 데이터 [GenRank.com](https://www.genrank.com)

**[바로 써 보기][app]** (가입 없음): [내 주소 점검][check], [답 검문][gate], [막았는데 실림][footnotes], [시연 영상](https://youtube.com/shorts/q4SFZ5UV2Ho)

<img src="public/screenshots/result-390.png" width="200" alt="이 서비스의 배포 주소를 실제로 점검한 결과 화면. 각주에 실린 횟수 0번, 빈 창 띠와 열린 네 문, 열람 허가 도장 100점, 아래에 고정된 결과 보내기와 다른 주소 단추">

점검 결과는 각주에 실린 횟수, 내 창 아래 1층에 네 문(Claude, GPT, 구글, 네이버)이 선 건물, 판정 도장과 네 문의 뜻, 지금 할 일 순서입니다. "내 글이 실렸나"와 "봇이 들어올 수 있나"에 먼저 답하려는 순서입니다.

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

주소를 넣으면 각주에 실린 횟수와 막아 둔 글, Claude, GPT, 구글, 네이버의 네 문, 판정 도장이 그 사이트에 맞게 나옵니다. 사이트를 읽는 동안에는 저장해 둔 각주 횟수를 먼저 보이고(`/api/mine`, `stored-count.ts`), 네 문의 뜻은 "robots.txt에 네 회사의 검색 봇을 첫 화면에서 막는 줄이 없다는 뜻이에요."처럼 한 줄로 적습니다(`doors-say.ts`). 고칠 것이 있으면 **"지금 할 일"** 칸에 고친 파일이 나오고, 아래 "결과 보내기"에서 담당자에게 보낼 글을 챙깁니다(`src/components/TodoActions.tsx`). 네이버 블로그처럼 robots.txt를 고칠 수 없는 곳에는 이 단추 대신 안내가 나옵니다.

| 할 일 | 화면의 단추 |
|---|---|
| 고친 파일 받기 | "robots.txt 복사", "다운로드" (llms.txt도 같음) |
| 코딩 도구에 맡기기 | "코딩 도구용 프롬프트 복사" |
| 담당자에게 보내기 | "결과 보내기"의 "담당자에게 보낼 글 복사" (할 일이 있거나 네 문 가운데 닫힌 곳이 있을 때, `ResultCopy.tsx`) |
| 올린 뒤 확인 | "올렸어요, 다시 점검" |

## 다시 여는 날과 그날 보이는 말

AI 답의 각주는 주마다 바뀝니다. 2026-12-27 주 765쪽 중 앞 주에도 각주였던 것은 291쪽입니다. 다음 주 자료는 2027-01-05에 들어올 예정입니다. 로그인은 없고 지난 점검과 맡긴 질문은 이 브라우저에만 남습니다.

| 다시 여는 때 | 화면에 나오는 말 | 코드 |
|---|---|---|
| 처음 점검할 때 | 지난주 내 창 가운데 꺼진 것과 새로 켜진 것. 지난주 창이 모두 꺼진 사이트에는 "지난주 각주에 있던 사이트 593곳 중 289곳이 이번 주에는 하나도 없어요."도 함께 나옵니다 | `footnotes/move.ts` |
| 새 측정 주가 나온 뒤 첫 화면을 열 때 | "2027-01-03 주 측정이 새로 나왔어요."처럼 새 주를 알리고, 지난번에 점검한 주소와 점수, "다시 점검해 달라진 것 보기" 단추를 보입니다 | `Revisit.tsx` |
| 같은 주소를 다시 점검할 때 | "지난번(2026-12-30)과 달라진 것" 아래에 새로 실린 각주 수와 바뀐 봇 판정이 나옵니다 | `CheckClient.tsx` |
| 질문 하나를 맡겨 뒀을 때 | 새 주가 나오기 전에는 "맡겨 둔 질문 유아 책상 의자: 12월 27일 주 뒤의 새 측정은 아직이에요", 나온 뒤에는 새로 달린 글과 빠진 글의 수 | `QuestionWatch.tsx` |
| 한 달 뒤 재점검 일정을 받아 뒀을 때 | 결과 아래 접기의 "재점검 일정(.ics)"을 받으면 일정 제목이 "genrank.com: AI 각주 창 32개가 남았는지 보기"처럼 되고, 설명에 지난 값("12월 27일 주에는 AI 답의 각주에 34번 실렸고 창은 32개였어요.")이 남습니다. 0번이었으면 고른 질문과 GenRank.com 질문 링크를 적습니다 | `recheck-ics.ts` |
| 화면을 열지 않아도 | "매주 결과를 내 달력에 받기"를 누르면 막아 둔 글이 각주에 몇 번 실렸는지가 주마다 달력 일정으로 들어옵니다 | `WatchLinks.tsx`, `/watch/{도메인}` |

다음 주를 먼저 적어 두기도 합니다. 2026-12-27 주 각주의 28~34%가 2027-01-03 주에도 같은 질문, 같은 AI의 답에 달릴 것이라고 적었고, 맞든 틀리든 [예보 장부](https://ai-readable-site-check.vercel.app/about#forecast)에 남깁니다.

## 휴대폰 화면과 디자인

각주 하나는 **창 하나**, 봇 하나를 들이는지는 **문 하나**, 판정은 서류에 찍는 **도장**입니다. 첫 화면은 주소 입력창과 창 765개짜리 건물 한 채이고, 막힌 창에는 붉은 덧문이 내려옵니다. 비슷한 카드나 숫자 상자는 늘어놓지 않습니다. 종이색 `#F6F2EA` 바탕을 1px 선으로 나눕니다. 닫힘을 뜻하는 강조색은 도장색 `#B42318` 하나이고 켜진 창은 노랑, 링크는 파랑입니다. 보라와 파랑 그라데이션, 화면의 그림 이모지는 없습니다. 그라데이션 함수는 덧문 줄무늬 같은 모양과 불러오는 동안의 자리 표시에만 씁니다. 글꼴은 직접 내려보내는 Pretendard이고 한글은 낱말 단위로 줄을 바꿉니다(`src/app/globals.css`, `styles-screens.css`, `styles-wide.css`).

390px 첫 화면은 위에서부터 하는 일 한 줄, 발견 제목, 근거 수와 원문 링크, 주소 입력창, 예시 단추와 새 주가 나오는 날짜, 내 창 안내 한 줄, 창의 뜻 한 줄과 봇 고르기, 건물 위쪽입니다. 질문 맡기기와 봇 접속 안내는 건물 아래에 있습니다. 아래는 2026-12-31에 컴퓨터 Chrome의 휴대폰 흉내로 잰 값입니다.

| 첫 화면에서 잰 것 | 320×568 | 390×844 |
|---|---|---|
| 제목 | 25px, 두 줄 | 28.9px, 두 줄 |
| 주소 입력칸과 확인 단추 | 높이 58px, 위에서 371px에 끝남 | 높이 58px, 위에서 381px에 끝남 |
| 예시 단추, 새 주 날짜 | 높이 44px | 높이 44px |
| 좌우 여백 | 16px | 16px |
| 건물 지붕이 시작하는 곳 | 556px (조금 밀면 보임) | 565px (밀지 않아도 보임) |

화면 폭에 따라 첫 화면은 이렇게 바뀝니다. 규칙은 `styles-screens.css`와 `styles-wide.css`의 `@media`에 있습니다.

| 화면 폭 | 첫 화면 배치 |
|---|---|
| 359px 이하 | 한 단. 건물을 240px로 줄여 가운데에 둡니다 |
| 360~520px | 한 단. 입력칸과 확인 단추가 한 줄이고 건물은 452px 폭까지 화면 양 끝을 채웁니다 |
| 521~719px | 한 단. 입력칸과 확인 단추가 한 줄이고 건물은 420px로 왼쪽에 섭니다 |
| 720~899px | 두 단. 건물 340px, 그 오른쪽에 입력창 |
| 900px 이상 | 두 단. 건물 500px, 그 오른쪽에 입력창 |

520px 이하에서는 화면 아래에 엄지가 닿는 단추 줄이 붙습니다. 결과 화면에는 "결과 보내기"(결과 링크를 복사하고 휴대폰이면 공유 창을 엽니다)와 "다른 주소"가 늘 보이고, 할 일이 있으면 "지금 할 일"이 함께 나옵니다. 첫 화면에서는 입력창이 위로 지나간 뒤에만 "내 사이트 주소 적기"가 나옵니다(`ThumbBar.tsx`).

`src/lib/__tests__/mobile.check.mjs`가 push할 때마다 28개 화면과 긴 주소 결과를 320px과 390px에서 열어 가로 넘침과 44px보다 낮은 단추를 찾습니다. 2026-12-30에는 56번 모두 0건이었습니다. 배포 첫 화면의 PageSpeed Insights 휴대폰 값은 성능 96, 접근성 100입니다(2026-12-28).

<p>
<img src="public/screenshots/home-390.png" width="200" alt="휴대폰 첫 화면. 제목, 주소 입력창, 봇별 다섯 칸, 창으로 된 건물">
<img src="public/screenshots/gate-390.png" width="200" alt="답 검문소. 출처 가운데 그 AI에게 닫아 둔 글에 덧문이 내려온 화면">
</p>

## GenRank 자료: 원문 링크, 측정 주, 갱신

수치를 보여 주는 곳 옆에 GenRank.com 원문 링크와 측정 주를 둡니다. 화면의 문장과 그 곁 링크가 가는 곳을 네 가지만 옮깁니다.

| 화면의 문장 | 곁의 링크가 가는 곳 |
|---|---|
| [첫 화면][app] "12월 27일 주 답 252개 중 12개가 그랬어요." | 사례가 나온 질문 <https://www.genrank.com/ko-kr/q/baby-nursery-best-kids-desk-chair> |
| [점검 결과](https://ai-readable-site-check.vercel.app/check?domain=genrank.com) "네이버가 ‘첫 명품백으로 많이 사는 브랜드 추천해 줘’ 답에 글 2개를 실었어요." | 그 질문 <https://www.genrank.com/ko-kr/q/fashion-bags-best-general> |
| 같은 줄의 "핸드백 및 지갑 순위" | 그 분야 <https://www.genrank.com/ko-kr/c/products-fashion-bags> |
| [브랜드 화면](https://ai-readable-site-check.vercel.app/brand/patagonia-2) "AI 추천 {순위}위 / {전체}곳"과 측정 주 | 그 브랜드 <https://www.genrank.com/ko-kr/e/patagonia-2> |

인용 출처 집계는 [`/ko-kr/sources`](https://www.genrank.com/ko-kr/sources)로 갑니다. 주소는 `src/lib/genrank.ts` 한 곳에서 만들고, 자료를 보여 주는 화면마다 링크가 있는지 `evidence.test.ts`가 확인합니다.

서버는 순위와 측정 주 정보를 6시간마다, 브랜드 정보와 도메인 검색을 24시간마다 다시 읽고 점검 화면에 측정 주를 적습니다. 호출에 실패하면 `data/derived` 저장본을 쓰고 그렇다고 알립니다. 각주 자료는 `.github/workflows/refresh.yml`이 월요일과 화요일에 새 측정 주를 확인해 다시 읽고, 시험과 빌드를 통과하면 `main`에 올려 배포합니다(저장소 secret `GENRANK_API_KEY`가 있을 때). 2027-01-12부터 19일까지는 이 작업을 멈춥니다.

첫 문단의 12개를 나눠 보면 이렇습니다. 12개 중 8개(모두 Claude)는 Claude의 검색 봇을 이름으로 적어 막은 글이 있었고, 4개(모두 GPT)는 모든 봇(`*`)에게 적은 줄에 걸린 주소였습니다. 그 4개에는 상품 화면과 연결 주소처럼 글이 아닌 곳이 있습니다.

## 빈 결과, 느린 응답, 오류 때 나오는 말

빈칸으로 두지 않고 무슨 일인지와 다음에 할 일을 적습니다. 화면 문구 그대로입니다. 사진은 각주에 한 번도 없는 example.com을 점검한 화면입니다.

<img src="public/screenshots/empty-390.png" width="200" alt="example.com 점검 결과. 이 사이트가 실린 횟수 0번, 불 꺼진 빈 창 띠, 각주 건물에 내 창은 아직 없어요, 지난주에도 내 창은 없었어요">

| 언제 | 화면에 나오는 말 | 이어서 할 일 |
|---|---|---|
| 각주에 한 번도 없는 사이트([example.com](https://ai-readable-site-check.vercel.app/check?domain=example.com)) | "이 사이트가 실린 횟수 0번", "AI가 이 사이트를 한 번도 안 썼다는 뜻은 아니에요." | "지금 할 일"과, 질문을 골라 그 답에 실린 곳과 내 빈자리를 보는 칸 |
| 열리지 않는 주소 | "사이트에 연결하지 못했어요. 주소를 확인해 주세요." | "다시 시도" 단추 |
| 주소가 아닌 글 | "올바른 도메인이 아니에요. 예: myshop.co.kr" | 입력칸에서 고치기 |
| 인터넷이 끊김 | "네트워크 문제로 점검하지 못했어요. 연결을 확인하고 다시 시도해 주세요." | "다시 시도" 단추 |
| GenRank 응답이 8초를 넘김 | "GenRank 응답이 늦어 저장해 둔 값을 보여 드려요. 잠시 뒤 다시 시도해 주세요." | 저장본으로 이어서 봄 |
| GenRank 호출 한도(429) | "지금 GenRank 조회가 많아 저장해 둔 값을 보여 드려요." | 저장본으로 이어서 봄 |

앞의 네 줄은 `src/components/CheckClient.tsx`, `MyFootnotes.tsx`, `src/lib/check.ts`, `safe-fetch.ts`의 문구이고, 뒤의 두 줄은 `src/lib/genrank-api.ts`의 `describeFailure`가 보여 줍니다(시험 `genrank-api.test.ts`). 점검하는 동안에는 자리 표시가 보이고, 목록이 비었을 때의 말 17가지는 `src/lib/empty-states.ts`에 있습니다.

## 검색에 열리는 주소와 제목

질문, 분야, 브랜드, 측정 주마다 주소가 따로 있고 서버가 만든 HTML에 본문이 들어 있습니다. [sitemap.xml](https://ai-readable-site-check.vercel.app/sitemap.xml)에 올리는 주소는 237개이고(2026-12-30 빌드) sitemap에 올린 주소에는 noindex가 없습니다. 순위 표본이 적은 분야 화면은 noindex를 달고 sitemap에서 뺍니다. 제목, 설명, canonical, og:image는 주소마다 만듭니다.

```ts
// src/app/brand/[slug]/page.tsx 의 generateMetadata. 글과 canonical, openGraph 는 src/lib/page-meta.ts 가 만든다
return brandMeta({ name: b.name, slug: b.slug, top, names, measured: !!reading, score: r });
```

모든 주소의 제목과 설명은 `src/lib/page-meta.ts` 한 파일에 있습니다. 공유 그림은 `opengraph-image.tsx`와 `src/app/card`, 확인은 `page-meta.test.ts`와 `meta.check.mjs`입니다.

## 키와 시험

- **키**: `GENRANK_API_KEY`는 서버 환경 변수에서만 읽고 브라우저, 로그, 응답에 넣지 않습니다(`src/lib/genrank-api.ts`). 키가 있으면 `./setup-key.sh`로 넣습니다. 입력은 화면에 보이지 않고 `.env`에만 저장합니다.
- **시험**: `npm run typecheck`, `npm test`, `npm run test:meta`, `npm run test:mobile`

## 첫 화면에서 바로

- **점검**: 주소를 넣고 [확인]을 누릅니다. 주소가 없으면 [이 사이트] 예시를 누릅니다. 각주에 실린 횟수와 막아 둔 글, 판정 도장, 네 문, 지금 할 일이 차례로 나옵니다.
- **[한 벌 더](https://ai-readable-site-check.vercel.app/write)**: 접기를 펼치면 고른 질문에서 Claude와 GPT가 각주로 단 글 제목이 보입니다. 내 글을 붙여 넣고 제목을 적으면 HTML과 robots.txt 줄이 나오고, 글이 열릴 주소까지 적으면 sitemap 줄도 나옵니다.

## 색, 여백, 글꼴과 화면 사진

색과 여백, 글꼴의 값은 [자세한 설명](docs/DETAILS.md)에 있습니다.

<p>
<img src="public/screenshots/typing-390.png" width="200" alt="주소를 적는 동안의 첫 화면. genrank.com을 적자 건물에서 그 사이트의 글이 꽂힌 창 32개만 노랗게 남고, 입력창 아래에 닫힌 글 수와 GenRank.com 원문 링크가 보인다">
<img src="public/screenshots/shelf-390.png" width="200" alt="내 책장. 고른 네 곳의 글이 AI 네 곳의 검색 봇에게 닫혔는지 덧문과 열린 창으로 보이는 표">
<img src="public/screenshots/kept-390.png" width="200" alt="4주 개근 AI 각주 목록. 내 주소로 거르는 칸 아래에 네 번 모두 달린 글이 질문별로 적혀 있다">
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

| 주소 | 수 | 열어 보기 | title을 만들도록 부르는 곳 |
|---|---|---|---|
| `/footnotes/{질문}` | 42 | [유아 책상 의자](https://ai-readable-site-check.vercel.app/footnotes/baby-nursery-best-kids-desk-chair) | `src/app/footnotes/[slug]/page.tsx` |
| `/footnotes/week/{주}` | 4 | [12월 27일 주](https://ai-readable-site-check.vercel.app/footnotes/week/2026-12-27) | `src/app/footnotes/week/[week]/page.tsx` |
| `/category/{분야}` | 8 | [패션 잡화](https://ai-readable-site-check.vercel.app/category/products-fashion-accessories) | `src/app/category/[key]/page.tsx` |
| `/brand/{브랜드}` | 165 | [Patagonia](https://ai-readable-site-check.vercel.app/brand/patagonia-2) | `src/app/brand/[slug]/page.tsx` |
| 고정 화면 | 18 | [차단 확인](https://ai-readable-site-check.vercel.app/check), [생성기](https://ai-readable-site-check.vercel.app/generate), [답 검문소](https://ai-readable-site-check.vercel.app/gate) | `src/lib/page-meta.ts` |

[robots.txt](https://ai-readable-site-check.vercel.app/robots.txt)는 GPTBot, ClaudeBot 같은 AI 크롤러를 이름으로 허용하고 [llms.txt](https://ai-readable-site-check.vercel.app/llms.txt)에 주요 주소를 적었습니다.

## 4주 개근 기록

2026-12-06부터 12-27 주까지 네 번 모두 같은 질문의 같은 AI 답에 달린 각주는 1,337개 중 142개였습니다(질문, AI, 주소의 짝으로 센 수입니다. 여러 AI가 함께 단 글이 있어 주소로만 세면 더 적습니다). 매주 저장해 둔 기록이 있어야 셀 수 있습니다. [개근 각주](https://ai-readable-site-check.vercel.app/kept)에서 글마다 기록 주소를 복사할 수 있습니다. 12월 4주로 고정한 기록입니다. 출처: [GenRank.com](https://www.genrank.com/ko-kr/sources).

## 주소별 제목과 확인하는 시험

**주소마다 다른 제목과 설명.** 서버 HTML의 `<title>`과 `<meta name="description">` 값입니다. 공유 그림(og:image)도 주소마다 따로 만듭니다.

| 주소 | `<title>` 앞부분 | description 앞부분 |
|---|---|---|
| [`/footnotes`](https://ai-readable-site-check.vercel.app/footnotes) | AI 출입 명부, 막아 둔 글이 AI 각주에 있었어요 | AI 답변 252개가 단 각주를 사이트의 robots.txt와 대조했어요 |
| [`/generate`](https://ai-readable-site-check.vercel.app/generate) | llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기 | AI 크롤러(GPTBot, ClaudeBot, Google-Extended 등)를 허용하는 |
| [`/footnotes/{질문}`](https://ai-readable-site-check.vercel.app/footnotes/baby-nursery-best-kids-desk-chair) | "바른 자세 잡아주는 유아 책상 의자 추천해 줘" AI 답의 각주 N개 | 12월 27일 주 AI 6곳이 "바른 자세 잡아주는 유아 책상 의자 추천해 줘"에 답하며 |
| [`/brand/{브랜드}`](https://ai-readable-site-check.vercel.app/brand/patagonia-2) | {브랜드} AI 추천 {분야} {순위}위, 사이트는 AI에 열려 있을까 | Patagonia 사이트의 robots.txt, AI 크롤러 허용 여부 |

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

## 달력으로 받는 주간 결과

사이트를 점검하면 "매주 결과를 내 달력에 받기" 단추가 나옵니다. `/watch/{도메인}`은 그 사이트가 이번 주 각주에 몇 번 실렸고 그중 막아 둔 글이 몇 번인지를 달력 일정으로 내주는 구독 주소입니다. 주간 작업이 새 측정 주를 반영하면 같은 주소에 새 일정이 담겨, 화면을 열지 않아도 휴대폰 달력에서 보게 됩니다. 로그인과 개인 정보는 필요 없고 남의 사이트를 새로 부르지 않습니다(`src/lib/footnotes/calendar.ts`, `calendar.test.ts`). 첫 화면 아래에서는 다음 주에 막힌 글을 각주로 든 답이 몇 개일지 맞혀 두고, 그 주 자료가 반영된 뒤에 다시 열어 확인합니다.

## 예보 장부

적은 때는 커밋 날짜로 확인합니다. 지난 세 번은 30%, 29%, 31%였습니다(뒤에 센 값, `node scripts/forecast-past.mjs`). 질문이나 AI가 바뀌어 견줄 수 없으면 채점하지 못했다고 적습니다.

## 화면에서 할 수 있는 일

- [또 그 자리](https://ai-readable-site-check.vercel.app/again)의 4주 돌려 보기에서 주를 고르면 그 주에 막은 글이 달린 곳에 덧문이 내려옵니다. 4주 이상 이어서 막은 글이 달린 질문과 AI의 짝은 주마다 네 칸으로 보여 주고, 막은 글을 단 적 있는 곳의 전체 표도 접어 두었습니다.
- [분실물 보관소](https://ai-readable-site-check.vercel.app/lost)는 한 주 만에 각주에서 빠진 글을 맡아 두고 주소로 찾게 합니다.
- 점검 결과는 네 칸 글로 복사하고, 할 일이 있거나 닫힌 곳이 있으면 담당자에게 보낼 글도 만듭니다. 방금 점검한 robots.txt는 시험대에 불러옵니다.
- 새 측정 주는 [RSS](https://ai-readable-site-check.vercel.app/feed.xml)로 받을 수 있습니다.
- 홈에서 건물 아래를 펼치면 그 답이 나온 GenRank.com 질문 10개와 분야별 GenRank.com 순위 14곳이 링크로 나옵니다. 건물 아래에는 닫힌 창 가운데 지난주 각주에 없던 글이 몇 개인지(2026-12-27 주에는 59개 중 42개)와 이번 주 실제 사례 하나를 적습니다. "지난주 창만 남기기"를 누르면 765쪽 중 291쪽만 남고 닫힌 창은 17개입니다(`src/components/BuildingHero.tsx`).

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
