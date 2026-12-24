# AI에게 읽히는 사이트인가

AI의 답에 달린 각주를 robots.txt와 대조해 "들어오지 마세요"라고 적힌 글이 실린 곳을 보여 주고, 내 사이트의 문이 어느 AI에게 열려 있는지 확인해 고칠 파일을 내주는 도구입니다. 데이터는 [GenRank.com](https://www.genrank.com)의 AI 답과 순위입니다.

- 배포: https://ai-readable-site-check.vercel.app
- [첫 화면](https://ai-readable-site-check.vercel.app)에서 실제 질문 하나의 각주 가운데 AI에게 막아 둔 곳의 글이 어느 것인지 먼저 맞혀 봅니다. 고르면 도장이 차례로 찍히고, 도장을 누르면 robots.txt의 그 줄과 GenRank 질문 링크가 펴지고, 결과는 그림 한 장으로 나눌 수 있습니다.
- 내 도메인을 넣으면 이번 주 AI 답의 각주에 몇 번 실렸고 그중 그 AI에게 막아 둔 글이 몇 번인지 알려 줍니다.

## 이 서비스에서만 보이는 값

2026-12-20 주 답변을 2026-12-24에 읽은 robots.txt와 대조했습니다. 답 252개 중 14개가 그 AI의 검색용 봇에게 막혀 있다고 적힌 글을 각주로 달았습니다.

| AI의 답 | Claude | GPT | 구글 | 네이버 |
|---|---|---|---|---|
| 그런 각주가 있는 답 | 42개 중 8개 | 42개 중 5개 | 84개 중 1개 | 84개 중 0개 |

규칙을 어겼다는 뜻은 아닙니다. 검색 색인이나 제휴, 막기 전에 읽은 사본을 거쳤을 수 있습니다. 질문 42개만 뽑은 표본이고 네이버의 네이버 글과 구글의 구글, 유튜브 글은 빼고 세었으므로 AI끼리의 순위로 읽기는 어렵습니다. 계산은 `src/lib/footnotes/ticket.ts`의 `byFamily`입니다.

## 휴대폰 화면 (390px)

<p>
<img src="public/screenshots/home-390.png" width="200" alt="휴대폰 첫 화면. 주소 입력창 아래에 질문 하나와 고를 수 있는 각주가 있다">
<img src="public/screenshots/result-390.png" width="200" alt="점검 결과에 판정 도장, 지금 할 일, 네 문 순서로 보인다">
<img src="public/screenshots/footnotes-390.png" width="200" alt="AI 출입 명부. 이번 주에 달라진 수와 네 칸 장부가 보인다">
<img src="public/screenshots/preview-390.png" width="200" alt="robots.txt 한 줄을 켜자 각주에 막았는데 실림 도장이 찍혔다">
</p>

**검사 결과**: 13개 화면을 320px과 390px에서 열어 가로 넘침 0, 누르는 곳 44px 미만 0입니다(2026-12-25). 검사는 `src/lib/__tests__/mobile.check.mjs`이고 push마다 CI에서 돕니다. 문장 속에 섞인 링크는 WCAG의 예외에 따라 뺍니다.

- 첫 화면에서 스크롤 없이 주소를 넣고 바로 아래에서 각주 맞히기를 시작합니다.
- 점검 결과는 도메인, 판정 도장, 지금 할 일, 네 문, 근거 순서이고 나머지는 접혀 있습니다.
- 다시 온 사람에게는 지난번 주소가 맨 위에 보입니다. 누르면 다시 점검해 문 네 개와 새 각주를 견줍니다. 기록은 이 브라우저에만 있습니다.
- 네 문과 AI별 값은 좁은 화면에서도 나란히 두어 견줄 수 있게 했습니다.
- 도장은 자바스크립트가 없으면 처음부터 찍혀 있고, 움직임 줄이기 설정에서는 애니메이션 없이 찍힙니다.

## 수치가 가는 GenRank 주소

| 화면 | 수치 | GenRank 주소 |
|---|---|---|
| 홈 검표, 출입 명부, 미리보기 | 각주와 막았는데 실린 답 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과 | 각주에 실린 횟수 | `/ko-kr/q/{질문}`, `/ko-kr/c/{분야}` |
| 점검 결과, 브랜드, 카테고리 | 순위와 사이트 읽기 | `/ko-kr/e/{브랜드}`, `/ko-kr/c/{분야}` |
| 홈 '숫자의 원문', 크롤러별 현황 | 인용 출처 | `/ko-kr/sources` |

주소를 만드는 코드는 `src/lib/genrank.ts` 한 곳입니다. 열림 점수는 이 앱이 robots.txt와 llms.txt, sitemap으로 계산한 값이라 GenRank에 같은 수치가 없습니다. 점검 결과의 각주 횟수는 호출할 때마다 새로 묻지 않고 수집 때 저장한 API 응답(`data/derived/footnotes.json`)에서 셉니다. API는 서버에서만 부르고 키는 브라우저나 로그에 넣지 않습니다. 호출에 실패하면 저장본을 쓰고 화면에 그렇게 적습니다.

## 빈 결과와 주소별 메타

| 무엇 | 코드 | 시험 |
|---|---|---|
| 보여 줄 것이 없을 때의 말 16가지 | `src/lib/empty-states.ts`, `<EmptyState>` | `empty-states.test.ts` |
| 주소별 title, description, og:image | `src/lib/page-meta.ts`의 `PAGES` 표 | `page-meta.test.ts`, `meta.check.mjs` |
| 320px, 390px 넘침과 44px | `src/app/globals.css` | `mobile.check.mjs` |

## 실행

```bash
npm ci && npm run dev        # http://localhost:3000, 키가 없으면 저장본으로 동작
npm run typecheck && npm test
```

## 수집 방법과 robots.txt

남의 사이트에는 GenRankCheck라는 이름으로 요청합니다. robots.txt를 먼저 읽고, GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다(`src/lib/robots-gate.ts`). AI 봇 이름을 붙인 점검 요청은 robots.txt가 그 봇에게도 허용할 때만 보냅니다. robots.txt를 읽지 못하면(서버 오류, 429, 연결 실패) 아무것도 더 요청하지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API에서 가져옵니다.

## AI 출입 명부 (/footnotes)

GenRank의 AI 답변이 단 각주마다 그 사이트의 robots.txt를 대조합니다. 막혀 있다고 적힌 주소가 답한 AI의 각주에 있으면 근거 줄과 함께 보여 줍니다. 규칙을 어겼다는 뜻은 아니며 AI가 어떤 경로로 읽었는지는 알 수 없습니다.

2026-12-20 주 답변을 2026-12-24에 읽은 robots.txt와 대조하면 답변 252개 중 14개, 각주 1,333쪽 중 18쪽이 그랬습니다. 18쪽 가운데 15쪽은 구글의 검색용 봇에게는 열려 있었고 3쪽은 네 곳 모두에게 닫혀 있었습니다.

- 네 문은 Claude, GPT, 구글, 네이버의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것입니다.
- `/check`와 `/footnotes` 아래의 "robots.txt 붙여 넣어 보기"는 붙여 넣은 파일의 네 문을 브라우저 안에서 판정합니다. 외부 요청은 없습니다.
- 주별 명부는 2026년 12월 6일, 13일, 20일 주를 견줍니다. 달라진 것은 각주이고 robots.txt는 한 번 읽었습니다. 새 주는 사람이 스크립트를 실행해 커밋해야 올라옵니다.
- 수집은 `scripts/footnotes.mjs`(남의 사이트에서는 robots.txt만 읽음), 판정은 `src/lib/footnotes/`, 결과는 `data/derived/footnotes.json`과 `door-weeks.json`입니다.

## 더 읽기

- [자세한 설명](docs/DETAILS.md): 원문 링크 위치, 디자인 선택, 화면, 점수 계산, API 호출 방식, 보안, 테스트
- [DESIGN.md](DESIGN.md)

## 사용한 AI 도구

Claude (Claude Code)로 코드를 작성하고 검토했습니다.

## 라이선스와 문의

코드는 MIT 라이선스입니다([LICENSE](LICENSE)). 순위와 사이트 읽기 데이터는 [GenRank.com](https://www.genrank.com) 소유이며 [약관](https://www.genrank.com/terms#data-license)을 따릅니다. GenRank 수치에는 출처 링크를 답니다. 문의나 오류 제보는 저장소 Issues에 남겨 주세요.
