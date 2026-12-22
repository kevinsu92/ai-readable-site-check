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
