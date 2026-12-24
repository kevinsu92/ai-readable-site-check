# AI에게 읽히는 사이트인가

배포 전날 쇼핑몰이나 블로그 운영자가 AI 검색에 내 사이트가 읽히는지 확인하고, 고칠 robots.txt와 llms.txt를 복사해 가는 도구입니다. [GenRank.com](https://www.genrank.com)의 AI 추천 순위 옆에 사이트의 AI 크롤러 준비도를 놓습니다.

- 배포: https://ai-readable-site-check.vercel.app
- 배포본 [자체 점검](https://ai-readable-site-check.vercel.app/check?domain=ai-readable-site-check.vercel.app)은 100점입니다(2026-12-22 확인).
- GenRank가 있어야 나오는 사실: AI 답변이 많이 인용한 국내 92곳 중 34곳은 AI 크롤러를 robots.txt로 막아 두었는데도 인용 상위에 있습니다. 인용은 2026-12-20 주 집계이고 robots.txt는 2026-12-22에 확인했으며, 이유는 알 수 없고 인과가 아닙니다.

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
| `/categories/{key}/questions`, `/questions/{slug}/results`, `/entities/{id}` | 각주 검표용 수집 | `scripts/footnotes.mjs` |
| `/categories/{key}/citations` | 분석용 수집(주 1회) | `scripts/sources.mjs` |

순위와 runs, 인용 출처는 6시간, overview와 도메인 검색은 24시간마다 다시 읽습니다. 실패하면 `data/derived` 저장본을 쓰고 화면에 어느 쪽인지와 측정 주를 적습니다. 숫자 옆에는 해당 GenRank 페이지의 원문 링크가 첫 HTML에 있습니다.

## 수집 방법과 robots.txt

남의 사이트에는 GenRankCheck라는 이름으로 요청합니다. robots.txt를 먼저 읽고, GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다(`src/lib/robots-gate.ts`). AI 봇 이름을 붙인 점검 요청은 robots.txt가 그 봇에게도 허용할 때만 보냅니다. robots.txt를 읽지 못하면(서버 오류, 429, 연결 실패) 아무것도 더 요청하지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API에서 가져옵니다.

## 화면 근거

| 점검 결과의 허가증 | 지금 할 일과 고친 파일 | 새 측정 주 알림 |
|---|---|---|
| <img src="docs/screens/result-390.png" width="220" alt="허가증 390px"> | <img src="docs/screens/todo-390.png" width="220" alt="지금 할 일 390px"> | <img src="docs/screens/newweek-390.png" width="220" alt="새 측정 주 알림 390px"> |

종이색 바탕에 붉은 도장색 하나를 쓰고, 색과 여백, 글꼴 토큰은 `src/app/globals.css`의 `:root`에 있습니다. 390px 가로 넘침은 `scripts/mobile-shots.mjs`가 잽니다.

## AI 각주 검표 (/footnotes)

GenRank의 AI 답변이 단 각주를 robots.txt를 지키며 열고, 글쓴이가 대가를 받는다고 스스로 밝힌 문장을 찾아 질문별 검표지로 보여 줍니다. 수집은 `scripts/footnotes.mjs`, 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`입니다. 이용자 요청 때는 GenRank도 각주 페이지도 부르지 않습니다.

화면은 [각주 검표 목록](https://ai-readable-site-check.vercel.app/footnotes)과 [eSIM 질문 검표지](https://ai-readable-site-check.vercel.app/footnotes/telecom-mobile-best-general-3)에서 볼 수 있습니다. AI 여섯 곳의 도장에는 AI 이름과 기호(표기, ○, –)를 함께 적어 색만으로 구분하지 않게 했고, 브랜드 이름에는 도장을 찍지 않습니다.

| 질문 검표지 390px 라이트 | 질문 검표지 390px 다크 |
|---|---|
| <img src="docs/screens/footnotes-q-390-light.png" width="300" alt="eSIM 추천 질문의 검표지. 원문 링크와 측정 주 아래에 AI 여섯 곳의 도장이 있다"> | <img src="docs/screens/footnotes-q-390-dark.png" width="300" alt="같은 검표지의 다크 화면"> |

목록과 검표지를 320, 390, 768, 1280px에서 라이트와 다크로 찍은 그림은 `docs/screens/footnotes-{320,390,768,1280}-{light,dark}.png`와 `footnotes-q-{320,390,768,1280}-{light,dark}.png`에 있습니다.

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
| 순위에 없는 도메인 | 순위가 없다고 알리고 점검 결과는 보여 줌 | `src/components/CheckClient.tsx` |
| 인용 0건과 조회 실패 | "기록이 없어요"와 "확인하지 못했어요"를 구분 | `src/lib/headline.ts` |
| 순위 표본 0곳 | 이유와 원문 링크, 다른 카테고리 안내 | `src/app/category/[key]/page.tsx` |
| 검색 결과 0곳 | 검색어나 필터를 바꾸라고 안내 | `src/components/CategoryList.tsx` |
| 각주를 열 수 없음 | 열람 불가와 이유를 표시 | `src/components/FootnoteSheet.tsx` |
| 사이트 연결 실패 | 이유를 알리고 다시 시도 | `src/lib/check.ts` |

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 원문 링크 위치, 디자인 선택, 화면, 점수 계산, API 호출 방식, 보안, 테스트
- [DESIGN.md](DESIGN.md)

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. 화면의 모든 수치에는 `Source: GenRank.com`을 표기합니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.
