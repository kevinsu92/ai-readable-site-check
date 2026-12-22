# dataset.json 스키마 메모 (개발 담당 확인용)

- `src/lib/types.ts`의 `Dataset` 계약을 그대로 따름. **필드 추가 없음.**
- 변환 규칙: GenRank 실제 응답의 `reading.robots`는 문자열(`found`/`none`/`unreadable`) → `Reading.robots: boolean` = (`=== 'found'`). `status`(HTTP 상태), `read_at`은 계약에 없어 제외(서버가 403/429/연결실패면 robots=false, crawlers={}).
- `crawlers`의 키는 GenRank 토큰 전체(gptbot, claudebot, daum, yeti, bingbot…). 값은 open|closed|partial 중 실제로는 open/closed. 화면의 AI 크롤러 판정은 gptbot·claudebot·google-extended·perplexitybot 4종 권장.
- `categories[].rankings`는 표본에 든 브랜드만(원본 순위 재배포 회피), 표본 브랜드가 0인 카테고리는 제외. `total`은 카테고리 전체 브랜드 수.
- `brands[].categories`: 수집한 상위 100위 내 순위만(`previous_rank` 포함).
- `meta.reading_measured`: GenRank reading `read_at` 범위. `meta.sample=false`.
- 직접 확인(probe) 결과, 인용 출처 통계, 한계 목록은 계약 밖이라 `stats.json`에 둠(앱에서 쓰려면 `cited_sources`, `by_rank_band`, `limitations`, `closed_but_top10` 참조).
- `findings[]`는 `findings.json`을 그대로 삽입(id/label/value/detail).
- 추가(하위호환): `brands[].reading.robots_state`: 'found'|'none'|'unreadable'. GenRank reading.robots 문자열 그대로, 서버 403/429/연결실패는 'unreadable', 직접 확인에서 robots.txt가 404면 'none'(파일 없음=전부 허용). 기존 `robots`(boolean)는 그대로 유지(=found).
- stats.json `cited_sources.top100_domains[]`(dataset.json에는 없음): {domain, answers, type, robots_state, core_blocked, scope, checked_at}. scope 기준: full=핵심 AI 크롤러 4종(gptbot·claudebot·google-extended·perplexitybot) 중 하나 이상이 `Disallow: /`(루트 전체 차단), partial=전체 차단은 없고 특정 경로만 Disallow, none=robots.txt 없음(404) 또는 4종 모두 차단 없음, unknown=robots.txt를 못 읽음(403/429/연결실패). 같은 위치의 `closed_core_share_excluding_naver`에 네이버 계열(naver.com·naver.net·nate.com·daum.net·kakao.com 및 하위) 제외 가중/비가중 비율과 계산 방법 주석이 있음.
- **UA 실측('선언 vs 실제', 추가만)**: `scripts/uaprobe.mjs run|analyze`. 도메인 홈 `/`에 기준(일반 Chrome UA)·GPTBot·ClaudeBot·PerplexityBot UA로 각 1회 GET(모두 ` GenRankCheck-Simulation (+https://ai-readable-site-check.vercel.app/about#ua-simulation)` 접미). 헤더·본문 미저장, 리다이렉트 ≤3회(http/https만, 사설 IP면 중단), 타임아웃 8초, 동시 4개, 같은 도메인 요청 사이 2초, 429면 그 도메인 중단. 대상=data/raw/probe 중 reachable 528개(그중 인용 상위 100 중 98개).
  - `derived/ua-probe.json`: `{generated_at, ua_suffix, domains:[{domain, baseline|gptbot|claudebot|perplexitybot: {class, status}}]}`. class: `allow`(2xx/3xx)·`block`(401/403/429/451/5xx)·`undetermined`(타임아웃·연결실패·DNS 실패·사설 IP 리다이렉트, status 0)·`other`(그 외 4xx, 교차표 제외)·`skipped`(429로 중단). 도메인별로는 이 필드만 있음.
  - `stats.json > ua_probe`: `method`·`limitations`·`sample`, `baseline_response`, `ai_ua_response_counts/rates`, 교차표 `crosstab_all_sample`·`crosstab_top100_unweighted`·`crosstab_top100_weighted_by_answers`·`crosstab_top100_weighted_excluding_naver_family`(각각 `all`/`baseline_allowed` × `pooled_3bots`/봇별), `baseline_vs_ai_differs`. 교차표 `cells`={선언_실제}: `allow_allow`·`allow_block`(선언 허용·실제 차단)·`block_allow`('종이 위 차단': 선언 금지·실제 허용)·`block_block`. 비율은 {n,k,rate,ci95(Wilson)}, 가중판은 CI 없음.
  - 선언 규칙: 해당 봇(없으면 `*`) 그룹이 `Disallow: /`이면 금지, 일부 경로만 금지(partial)는 허용, robots.txt 404 등 4xx는 허용, 못 읽은 도메인(403/429/연결실패/HTML)은 교차표 제외. `baseline_allowed`=기준 UA가 허용인 도메인의 쌍만(전면 차단 WAF 영향 제거). 쌍은 봇×도메인이라 한 도메인의 3개 봇은 독립이 아님(CI는 참고).
