# AI에게 읽히는 사이트인가

2026-12-20 주 AI 답 252개 중 14개가, 답한 AI의 검색용 봇에게 막혀 있다고 적힌 글을 각주로 달았습니다. [출입 명부](https://ai-readable-site-check.vercel.app/footnotes)에서 근거 줄을 볼 수 있습니다.

2026-12-06부터 3주 동안 Claude, GPT, Gemini의 답 378개에는 네이버 블로그 각주가 0개였고 구글과 네이버의 검색창 AI는 776개를 달았습니다(`src/lib/footnotes/blog-finding.ts`).

AI의 답에 달린 각주를 robots.txt와 대조해 "들어오지 마세요"라고 적힌 글이 실린 곳을 보여 주고, 내 사이트의 문이 어느 AI에게 열려 있는지 확인해 고칠 파일을 내주는 도구입니다. 데이터는 [GenRank.com](https://www.genrank.com)의 AI 답과 순위입니다.

쓰는 사람은 쇼핑몰과 블로그 운영자입니다. 새 사이트를 배포하기 전날이나 AI 검색에 우리 글이 안 보인다고 느낀 날에 열어 주소를 넣고, 고칠 robots.txt를 받아 올린 뒤 같은 화면에서 다시 점검합니다.

- 배포: https://ai-readable-site-check.vercel.app

## 실행

```bash
npm ci && npm run dev        # http://localhost:3000, 키가 없으면 저장본으로 동작
npm run typecheck && npm test
```

## 쓴 GenRank API 경로

기준 주소는 `https://www.genrank.com/api/v2`입니다. 화면을 그리는 호출은 서버 코드 `src/lib/genrank-api.ts`에만 있고 키 `GENRANK_API_KEY`는 브라우저, 로그, 응답에 넣지 않습니다.

| 경로 | 화면에 쓰는 곳 | 부르는 코드 |
|---|---|---|
| `/runs` | 홈에서 새 측정 주 확인 | `src/app/page.tsx` |
| `/entities/search?domain=` | 입력한 도메인의 브랜드 찾기 | `src/lib/live.ts` (`/check`, `/api/check`) |
| `/entities/{id}/overview` | 순위, 사이트 읽기, 인용 출처 | `src/lib/live.ts`, `src/lib/compare.ts` (점검 결과, 브랜드) |
| `/categories/{key}/rankings` | 분야 순위와 비교 | `src/lib/live.ts`, `src/lib/compare.ts` |
| `/categories/{key}/questions`, `/questions/{slug}/results` | 각주 건물과 출입 명부의 AI 답과 각주 | `scripts/footnotes.mjs` |
| `/sources`, `/categories/{key}/citations` | 인용 출처 집계 | `scripts/sources.mjs` |

순위와 runs는 6시간, overview와 도메인 검색은 24시간마다 서버가 다시 읽고 점검 화면에 측정 주를 적습니다. 호출에 실패하면 `data/derived` 저장본을 쓰고 그렇다고 알립니다. 각주 자료는 `.github/workflows/refresh.yml`이 월요일과 화요일에 새 측정 주를 확인해 다시 읽고, 시험과 빌드를 통과하면 `main`에 올려 배포합니다(저장소 secret `GENRANK_API_KEY`가 있을 때).

## 휴대폰 화면 (390px)

첫 화면은 위에서부터 질문 한 줄, 주소 입력창과 확인 단추, 큰 숫자 0개, AI별 기록 링크, 창문 812개짜리 건물입니다. 처음 온 사람은 설명을 읽지 않고 주소를 넣으면 되고, 주소가 없으면 네이버 블로그와 티스토리 링크를 누릅니다. 다시 온 사람은 맨 위의 지난번 주소를 누르거나 받아 둔 달력 일정에서 새 주 결과를 봅니다.

<p>
<img src="public/screenshots/home-390.png" width="200" alt="휴대폰 첫 화면. 수치 문장과 주소 입력창 아래에 창문으로 가득한 건물과 방문객 단추 넷이 있다">
<img src="public/screenshots/result-390.png" width="200" alt="점검 결과에 판정 도장, 지금 할 일, 네 문 순서로 보인다">
<img src="public/screenshots/footnotes-390.png" width="200" alt="AI 출입 명부. 각주 가운데 막힌 곳의 글을 맞히는 문제가 보인다">
<img src="public/screenshots/preview-390.png" width="200" alt="robots.txt 한 줄을 켜자 각주에 막았는데 실림 도장이 찍혔다">
</p>

**디자인**: 종이색 바탕(`#F6F2EA`)에 검정 잉크와 붉은 도장색(`#B42318`) 하나를 씁니다. 그라데이션 배경과 그림 이모지는 쓰지 않았습니다. 글꼴은 Pretendard이고 제목 28~40px, 본문 16px, 보조 13.5px의 세 단계입니다. 여백은 4, 8, 16, 24, 40, 64px만 씁니다. 건물만 밤색 벽(`#1B1A17`)에 켜진 창으로 그렸습니다. 값은 `src/app/globals.css`의 `:root`에 있습니다.

**검사 결과**: 13개 화면을 320px과 390px에서 열어 가로 넘침 0, 누르는 곳 44px 미만 0입니다(2026-12-25). 검사는 `src/lib/__tests__/mobile.check.mjs`이고 push마다 CI에서 돕니다. 문장 속에 섞인 링크는 WCAG의 예외에 따라 뺍니다.

- 첫 화면에서 스크롤 없이 주소를 넣고 바로 아래에서 건물의 방문객을 바꿔 볼 수 있습니다.
- 점검 결과는 도메인, 판정 도장, 네 문, 지금 할 일, GenRank 각주 순서이고 근거는 접혀 있습니다.
- 다시 온 사람에게는 지난번 주소가 맨 위에 보입니다. 누르면 다시 점검해 문 네 개와 새 각주를 견줍니다. 기록은 이 브라우저에만 있습니다.
- 네 문과 AI별 값은 좁은 화면에서도 나란히 두어 견줄 수 있게 했습니다.
- 방문객 전환은 라디오 단추와 CSS만으로 됩니다. 수치 문장은 서버 HTML에 있고 건물은 화면 낭독기에 한 문장으로 읽힙니다. 움직임 줄이기 설정에서는 덧문이 바로 바뀝니다.

## 블로그를 쓰는 사람에게

네이버 블로그나 티스토리 주소를 점검하면 robots.txt 고치기 안내 대신 [AI별 각주 수](src/components/PlatformRecord.tsx)가 나옵니다. 글쓴이가 고칠 수 없는 파일이라서입니다. 3주 동안 티스토리는 Claude와 GPT 답에 0번, Gemini 답에 131번 실렸습니다. 각주가 적은 이유는 이 자료로 알 수 없습니다.

느리거나 실패할 때의 처리입니다. 점검은 보통 5~10초 걸리며 그동안 자리 표시를 보여 줍니다. 실패하면 이유와 다시 시도 단추를 보여 주고, GenRank 호출이 안 되면 [저장해 둔 값](data/derived)을 씁니다.

## 다시 여는 이유

AI 답의 각주는 주마다 바뀝니다. 2026-12-20 주 건물의 812쪽 가운데 12-13 주에도 각주였던 것은 255쪽입니다. 그래서 사이트를 점검하면 "매주 결과를 내 달력에 받기" 단추가 나옵니다. `/watch/{도메인}`은 그 사이트가 이번 주 각주에 몇 번 실렸고 그중 막아 둔 글이 몇 번인지를 달력 일정으로 내주는 구독 주소입니다. 주간 작업이 새 측정 주를 반영하면 같은 주소에 새 일정이 담겨, 화면을 열지 않아도 휴대폰 달력에서 보게 됩니다. 로그인과 개인 정보는 필요 없고 남의 사이트를 새로 부르지 않습니다(`src/lib/footnotes/calendar.ts`, `calendar.test.ts`).

## 빈 결과와 주소별 메타

결과가 없으면 빈칸 대신 이유와 다음 할 일을 적습니다. 예를 들어 각주에 실린 적이 없는 사이트에는 0번이라고 쓰고 할 일을 이어서 보여 줍니다.

| 무엇 | 코드 | 시험 |
|---|---|---|
| 보여 줄 것이 없을 때의 말 16가지 | `src/lib/empty-states.ts`, `<EmptyState>` | `empty-states.test.ts` |
| 주소별 title, description, og:image | `src/lib/page-meta.ts`의 `PAGES` 표 | `page-meta.test.ts`, `meta.check.mjs` |
| 320px, 390px 넘침과 44px | `src/app/globals.css` | `mobile.check.mjs` |

## 화면에서 할 수 있는 일

- 첫 화면의 큰 숫자 바로 아래를 펼치면 그 답이 나온 GenRank.com 질문 11개가 링크로 나오고, 건물 아래를 펼치면 분야별 GenRank.com 순위 14곳이 나옵니다. 건물 아래에는 닫힌 창 89개 중 68개가 지난주에 없던 글이라는 문장과 이번 주 실제 사례 하나를 적습니다(`src/components/BuildingHero.tsx`).
- [첫 화면](https://ai-readable-site-check.vercel.app)은 건물 한 채입니다. 창 하나가 2026-12-20 주 AI 답에 각주로 달린 글 하나이고 층은 질문 분야 14개입니다. 어두운 벽에 열린 창은 노랗게 켜져 있고, 처음에는 어느 검색 봇 하나에게라도 닫힌 89개의 붉은 덧문이 보입니다. 방문객을 구글로 바꾸면 덧문이 5개로 줄고 Claude로 바꾸면 86개가 됩니다. 닫힌 창을 누르면 robots.txt의 그 줄과 GenRank 질문 링크, 그 글이 어느 주에 어느 AI의 각주에 꽂혔는지 적은 대출 카드가 펴집니다.
- 건물 아래의 "지난주 창만 남기기"를 누르면 812쪽 가운데 2026-12-13 주에도 각주였던 255쪽만 켜지고 나머지는 꺼집니다. 어느 AI가 달았는지와 질문은 가리지 않고 주소만 견줍니다. 표시는 `src/lib/footnotes/building.ts`의 `prev`이고 `footnotes-building.test.ts`가 확인합니다.
- 첫 화면 아래에서는 지난 3주의 실제 값(15, 12, 14개)을 보고 다음 주에 막힌 글을 각주로 든 답이 몇 개일지 맞힙니다. 고른 값은 브라우저에만 남고, 그 주 자료를 반영하면 맞았는지 알려 줍니다(`src/components/WeekGuess.tsx`).
- 900px보다 넓은 화면에서는 입력창과 건물이 두 단으로 놓입니다.
- 내 도메인을 점검하면 옥상에 내 창이 붙고, 이번 주 각주에 몇 번 실렸는지와 고칠 파일을 알려 줍니다.

## 이 서비스에서만 보이는 값

각주 812쪽을 검색 봇마다 대 본 값입니다. 어느 AI가 그 글을 달았는지와 상관없고, AI가 막힌 글을 읽었다는 뜻이 아닙니다.

| 검색 봇 | 구글 | 네이버 | GPT | Claude |
|---|---|---|---|---|
| 닫힌 곳 (812쪽 중) | 5 | 20 | 85 | 86 |

구글, 네이버, 유튜브, 레딧 글은 모두에게서 뺐고 13쪽은 판정하지 못했습니다. 닫힌 89쪽 중 18쪽이 세 사이트에 몰려 있습니다. 저장해 둔 robots.txt 원문으로 `scripts/building.mjs`가 계산하고 `footnotes-building.test.ts`가 확인합니다.

답한 AI에게 닫힌 각주만 따로 세면 이렇게 다릅니다. 답 252개 중 14개가 그 AI의 검색용 봇에게 막힌 글을 각주로 달았습니다. [출입 명부](https://ai-readable-site-check.vercel.app/footnotes) 위쪽에서는 그런 답 하나의 각주 가운데 어느 것이 막힌 곳의 글인지 먼저 맞혀 볼 수 있습니다.

| AI의 답 | Claude | GPT | 구글 | 네이버 |
|---|---|---|---|---|
| 그런 각주가 있는 답 | 42개 중 8개 | 42개 중 5개 | 84개 중 1개 | 84개 중 0개 |

규칙을 어겼다는 뜻은 아닙니다. 검색 색인이나 제휴, 막기 전에 읽은 사본을 거쳤을 수 있습니다. 질문 42개만 뽑은 표본이고 네이버의 네이버 글과 구글의 구글, 유튜브 글은 빼고 세었으므로 AI끼리의 순위로 읽기는 어렵습니다. 계산은 `src/lib/footnotes/ticket.ts`의 `byFamily`입니다.

다시 올 이유도 재 봤습니다. 2026-12-20 주 각주 1,386개 가운데 일주일 전 같은 AI의 같은 질문에도 있던 주소는 398개(29%)였습니다. 물을 때마다 달라지는 몫은 가려내지 못했습니다.

## 수치가 가는 GenRank 주소

| 화면 | 수치 | GenRank 주소 |
|---|---|---|
| 홈 건물, 출입 명부, 미리보기 | 각주와 막았는데 실린 답 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과 | 각주에 실린 횟수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과, 브랜드, 카테고리 | 순위와 사이트 읽기 | `/ko-kr/e/{브랜드}`, `/ko-kr/c/{분야}` |
| 홈 '층별 GenRank.com 원문', 크롤러별 현황 | 인용 출처 | `/ko-kr/sources` |

주소를 만드는 코드는 `src/lib/genrank.ts` 한 곳입니다. 열림 점수는 이 앱이 robots.txt와 llms.txt, sitemap으로 계산한 값이라 GenRank에 같은 수치가 없습니다. 점검 결과의 각주 횟수는 호출할 때마다 새로 묻지 않고 수집 때 저장한 API 응답(`data/derived/footnotes.json`)에서 셉니다. API는 서버에서만 부르고 키는 브라우저나 로그에 넣지 않습니다. 호출에 실패하면 저장본을 쓰고 화면에 그렇게 적습니다.

## 수집 방법과 robots.txt

남의 사이트에는 GenRankCheck라는 이름으로 요청합니다. robots.txt를 먼저 읽고, GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다(`src/lib/robots-gate.ts`). AI 봇 이름을 붙인 점검 요청은 robots.txt가 그 봇에게도 허용할 때만 보냅니다. robots.txt를 읽지 못하면(서버 오류, 429, 연결 실패) 아무것도 더 요청하지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API에서 가져옵니다.

## AI 출입 명부 (/footnotes)

GenRank의 AI 답변이 단 각주마다 그 사이트의 robots.txt를 대조합니다. 막혀 있다고 적힌 주소가 답한 AI의 각주에 있으면 근거 줄과 함께 보여 줍니다. 규칙을 어겼다는 뜻은 아니며 AI가 어떤 경로로 읽었는지는 알 수 없습니다.

2026-12-20 주 답변을 2026-12-24에 읽은 robots.txt와 대조하면 답변 252개 중 14개, 각주 1,333쪽 중 18쪽이 그랬습니다. 18쪽 가운데 15쪽은 구글의 검색용 봇에게는 열려 있었고 3쪽은 네 곳 모두에게 닫혀 있었습니다.

- 네 문은 Claude, GPT, 구글, 네이버의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것입니다.
- `/check`와 `/footnotes` 아래의 "robots.txt 붙여 넣어 보기"는 붙여 넣은 파일의 네 문을 브라우저 안에서 판정합니다. 외부 요청은 없습니다.
- 주별 명부는 2026년 12월 6일, 13일, 20일 주를 견줍니다. robots.txt는 마지막으로 갱신한 날 한 번 읽은 것을 모든 주에 댑니다. 새 주는 주간 작업(`node scripts/footnotes.mjs --weekly`)이 올립니다.
- 수집은 `scripts/footnotes.mjs`(남의 사이트에서는 robots.txt만 읽음), 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`과 `door-weeks.json`입니다.

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 원문 링크 위치, 디자인 선택, 화면, 점수 계산, API 호출 방식, 보안, 테스트
- [DESIGN.md](DESIGN.md)

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. GenRank 수치에는 출처 링크를 답니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.
