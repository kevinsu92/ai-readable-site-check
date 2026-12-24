# AI에게 읽히는 사이트인가

배포 전날 쇼핑몰이나 블로그 운영자가 AI 검색에 내 사이트가 읽히는지 확인하고, 고칠 robots.txt와 llms.txt를 복사해 가는 도구입니다. [GenRank.com](https://www.genrank.com)의 AI 추천 순위 옆에 사이트의 AI 크롤러 준비도를 놓습니다.

- 배포: https://ai-readable-site-check.vercel.app
- 배포본 [자체 점검](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app)은 100점입니다(2026-12-22 확인).
- 2026-12-20 주 AI 답 252개 중 14개가, 그 AI의 검색용 봇에게 robots.txt가 막혀 있다고 적은 글을 각주로 달았습니다(2026-12-24에 robots.txt 확인, [출입 명부](https://ai-readable-site-check.vercel.app/footnotes), 출처 [GenRank.com](https://www.genrank.com)).

## 휴대폰 화면 (390px)

<p>
<img src="public/screenshots/home-390.png" width="200" alt="휴대폰 첫 화면. 어두운 아치문 아래에 주소 입력창과 예시 단추가 있다">
<img src="public/screenshots/result-390.png" width="200" alt="점검 결과 맨 위에 이번 주 각주에 실린 횟수가 있고 그 아래에 Claude, GPT, 구글, 네이버의 네 문이 있다">
<img src="public/screenshots/footnotes-390.png" width="200" alt="AI 출입 명부. 이번 주에 달라진 수와 네 칸 장부가 보인다">
<img src="public/screenshots/preview-390.png" width="200" alt="robots.txt 한 줄을 켜자 각주에 막았는데 실림 도장이 찍혔다">
</p>

- 첫 화면에서 스크롤 없이 주소를 넣을 수 있게 문 그림을 낮게 그렸습니다.
- 다시 온 사람에게는 지난번에 확인한 주소가 맨 위에 보입니다. 한 번 누르면 다시 점검해 문 네 개와 새로 실린 각주를 지난번과 견줍니다. 기록은 이 브라우저에만 있습니다.
- 결과 맨 위에는 이번 주 AI 답의 각주에 이 사이트가 몇 번 실렸는지를 두 칸으로 크게 둡니다.
- 네 문은 세로로 쌓지 않고 좁은 화면에서도 네 칸을 유지해 한눈에 견줄 수 있습니다.
- 명부 장부는 처음 6쪽, 질문 목록은 처음 5개만 펴고 나머지는 단추로 엽니다.
- 390px에서 홈과 결과, 명부, 미리보기의 가로 넘침이 0인 것을 확인했습니다(2026-12-25).

## 어느 수치가 어느 GenRank 주소로 가나

| 화면 | 수치 | 가는 GenRank 주소 |
|---|---|---|
| 홈 | 각주 쪽지와 '이런 글을 단 답' 수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}`, 첫 화면 |
| 홈 '숫자의 원문' | 분야 순위와 인용 출처 | `/ko-kr/c/{분야}`, `/ko-kr/sources` |
| 점검 결과 | 각주에 실린 횟수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과 | 브랜드 순위와 인용 수, 분야 비교 | `/ko-kr/e/{브랜드}`, `/ko-kr/c/{분야}` |
| 출입 명부, 질문별, 주별 | 막았는데 실린 답 수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 미리보기 | 도장이 찍히는 각주 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 카테고리, 브랜드 | 순위와 사이트 읽기 | `/ko-kr/c/{분야}`, `/ko-kr/e/{브랜드}` |
| 크롤러별 현황 | 인용 상위 도메인 | `/ko-kr/sources` |

주소를 만드는 코드는 `src/lib/genrank.ts` 한 곳입니다. 열림 점수는 이 앱이 계산한 값이라 GenRank에 같은 수치가 없습니다.

[이 줄을 올리면](https://ai-readable-site-check.vercel.app/preview)에서는 robots.txt 한 줄을 켜고 끄며 이번 주 각주의 어디에 도장이 찍히는지 볼 수 있습니다. AI가 그 파일을 읽고 각주에서 뺀다는 뜻은 아닙니다.

## 실행

```bash
npm ci && npm run dev        # http://localhost:3000, 키가 없으면 저장본으로 동작
npm run typecheck && npm test
```

## 쓴 GenRank API 경로

서버 코드(`src/lib/genrank-api.ts`)만 호출하고 키 `GENRANK_API_KEY`는 브라우저, 로그, 응답에 넣지 않습니다.

| 경로 | 용도 | 호출하는 곳 |
|---|---|---|
| `/sources` | 홈의 인용 상위 도메인 다시 세기 | `src/app/page.tsx` |
| `/runs` | 새 측정 주 확인과 다시 점검 알림 | `src/app/page.tsx` |
| `/entities/search?domain=` | 입력한 도메인의 브랜드와 인용 수 | `src/lib/check.ts`(`/check`, `/api/check`) |
| `/entities/{id}/overview` | 순위, 사이트 읽기, 인용 출처, 추세 | `src/app/brand/[slug]/page.tsx`, `src/lib/check.ts` |
| `/categories/{key}/rankings` | 카테고리 순위와 비교 | `src/app/category/[key]/page.tsx`, `src/lib/compare.ts` |
| `/categories/{key}/questions`, `/questions/{slug}/results` | 출입 명부용 수집 | `scripts/footnotes.mjs` |
| `/categories/{key}/citations` | 분석용 수집(주 1회) | `scripts/sources.mjs` |

순위와 runs, 인용 출처는 6시간, overview와 도메인 검색은 24시간마다 다시 읽습니다. 실패하면 `data/derived` 저장본을 쓰고 화면에 어느 쪽인지와 측정 주를 적습니다. GenRank 수치에는 출처 링크가 첫 HTML에 있습니다.

### 점검 결과에서 API 응답이 판정을 바꾸는 곳

열림 점수는 robots.txt와 llms.txt, sitemap을 직접 읽어 계산합니다(`src/lib/readiness.ts`). GenRank 응답은 그 점수를 바꾸지 않고 아래 판정을 정합니다. 코드는 `src/lib/check.ts`에서 `/entities/search`와 `/overview`를 읽는 데서 시작합니다.

| 결과 화면 | API 응답에 따라 달라지는 것 | 코드 |
|---|---|---|
| 맨 위 한 문장 | 인용 답 수가 있으면 "이만큼 인용된 사이트인데 막혀 있다"로, 없으면 다른 문장으로 바뀜 | `src/lib/headline.ts` |
| 브랜드 판정 | 등록된 브랜드인지, 순위가 몇 위인지 | `src/lib/verdict.ts` |
| 분야 비교 | 어느 분야의 상위 10곳과 견줄지 | `src/lib/compare.ts` |
| 0번일 때 | 어느 분야에서 실린 곳을 대신 보여 줄지 | `src/lib/footnotes/mine.ts` |

## 고친 robots.txt

점검 결과의 파일은 지금 쓰는 robots.txt를 살리고 AI 봇 묶음만 바꿉니다. 막아 두었던 경로는 새 묶음에 옮겨 적고, 의도를 고르지 않으면 학습용 봇은 건드리지 않습니다. 원문을 읽지 못하면 덧붙일 줄만 드립니다(`src/lib/robots-merge.ts`).

## 수집 방법과 robots.txt

남의 사이트에는 GenRankCheck라는 이름으로 요청합니다. robots.txt를 먼저 읽고, GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다(`src/lib/robots-gate.ts`). AI 봇 이름을 붙인 점검 요청은 robots.txt가 그 봇에게도 허용할 때만 보냅니다. robots.txt를 읽지 못하면(서버 오류, 429, 연결 실패) 아무것도 더 요청하지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API에서 가져옵니다.

## 화면 근거

| 점검 결과의 허가증 | 지금 할 일과 고친 파일 | 새 측정 주 알림 |
|---|---|---|
| <img src="docs/screens/result-390.png" width="220" alt="허가증 390px"> | <img src="docs/screens/todo-390.png" width="220" alt="지금 할 일 390px"> | <img src="docs/screens/newweek-390.png" width="220" alt="새 측정 주 알림 390px"> |

종이색 바탕에 붉은 도장색 하나를 쓰고, 색과 여백, 글꼴 토큰은 `src/app/globals.css`의 `:root`에 있습니다. 390px 가로 넘침은 `scripts/mobile-shots.mjs`가 잽니다.

## AI 출입 명부 (/footnotes)

GenRank의 AI 답변이 단 각주마다 그 사이트의 robots.txt를 대조합니다. 막혀 있다고 적힌 주소가 답한 AI의 각주에 있으면 근거 줄과 함께 보여 줍니다. 규칙을 어겼다는 뜻은 아니며 AI가 어떤 경로로 읽었는지는 알 수 없습니다.

2026-12-20 주 답변을 2026-12-24에 읽은 robots.txt와 대조하면 답변 252개 중 14개, 각주 1,333쪽 중 18쪽이 그랬습니다. 18쪽 가운데 15쪽은 구글의 검색용 봇에게는 열려 있었고 3쪽은 네 곳 모두에게 닫혀 있었습니다.

- 네 문은 Claude, GPT, 구글, 네이버의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것입니다.
- `/check`와 `/footnotes` 아래의 "robots.txt 붙여 넣어 보기"는 붙여 넣은 파일의 네 문을 브라우저 안에서 판정합니다. 외부 요청은 없습니다.
- 주별 명부는 2026년 12월 6일, 13일, 20일 주를 견줍니다. 달라진 것은 각주이고 robots.txt는 한 번 읽었습니다. 새 주는 사람이 스크립트를 실행해 커밋해야 올라옵니다.
- 수집은 `scripts/footnotes.mjs`(남의 사이트에서는 robots.txt만 읽음), 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`과 `door-weeks.json`입니다.

## 점검 결과에서 이어서 하는 일

'지금 할 일' 카드는 고친 파일을 펼쳐 보여 주며 서버가 첫 HTML에 그립니다. 버튼 코드는 `src/components/TodoActions.tsx`에 있습니다.

| 버튼 | 하는 일 |
|---|---|
| robots.txt 복사 또는 llms.txt 복사 | 파일 전문을 클립보드에 담습니다. |
| 다운로드 | 같은 내용을 파일로 저장합니다. |
| 코딩 도구용 프롬프트 복사 | 점검 요약과 고칠 파일을 담은 지시문을 만듭니다(`src/lib/guide.ts`). |

## 빈 결과와 오류

| 상황 | 화면 | 코드 |
|---|---|---|
| 이번 주 각주에 한 번도 안 실린 도메인 | 0번이라고 알리고 그 분야에서 실린 곳을 보여 줌 | `src/components/MyFootnotes.tsx` |
| 순위에 없는 도메인 | 순위가 없다고 알리고 점검 결과는 보여 줌 | `src/components/CheckClient.tsx` |
| 인용 0건과 조회 실패 | "기록이 없어요"와 "확인하지 못했어요"를 구분 | `src/lib/headline.ts` |
| 순위 표본 0곳 | 이유와 원문 링크, 다른 카테고리 안내 | `src/app/category/[key]/page.tsx` |
| 검색 결과 0곳 | 검색어나 필터를 바꾸라고 안내 | `src/components/CategoryList.tsx` |
| 각주 사이트의 robots.txt를 읽지 못함 | 확인 못 함으로 표시 | `src/components/FootnoteSheet.tsx` |
| 사이트 연결 실패 | 이유를 알리고 다시 시도 | `src/lib/check.ts` |

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 원문 링크 위치, 디자인 선택, 화면, 점수 계산, API 호출 방식, 보안, 테스트
- [DESIGN.md](DESIGN.md)

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. GenRank 수치에는 출처 링크를 답니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.
