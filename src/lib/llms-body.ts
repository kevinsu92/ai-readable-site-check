import { getBrands, getCategories, getDataset, categorySummary, isThinCategory } from "./data.ts";
import { getFootnotes } from "./footnotes/data.ts";
import { sheetPages } from "./footnotes/summary.ts";
import { readiness } from "./readiness.ts";
import { HOME, homeHeadline } from "./home-headline.ts";
import fc from "../../data/derived/forecast.json";
import log from "../../data/derived/forecast-ledger.json";
import doorWeeks from "../../data/derived/door-weeks.json";
import { verdict, type Round } from "./footnotes/forecast.ts";
import { SITE_URL, GENRANK_ORIGIN } from "./genrank.ts";

const one = (s: string) => s.replace(/[\r\n\[\]]+/g, " ").trim();

export function llmsTxt(): string {
  const door = doorWeeks.weeks[doorWeeks.weeks.length - 1];
  const m = getDataset().meta;
  const cats = getCategories().filter((c) => !isThinCategory(c.key));
  const brands = getBrands().filter((b) => b.reading).slice(0, 150);
  return `# AI에게 읽히는 사이트인가

> AI 답의 각주를 robots.txt와 맞춰 그 AI에게 오지 말라고 적힌 글이 실렸는지 보여 주고, 다음 주에도 남을 각주의 비율을 예보해 채점하는 도구. 내 사이트 주소를 넣으면 각주에 실린 횟수와 들어올 수 있는 AI 봇을 확인하고 고칠 robots.txt와 llms.txt를 받습니다. 데이터 GenRank.com. 각주 측정 주: ${getFootnotes().weekStart}, 순위 측정 주: ${m.week_start}.

## 첫 화면의 발견

[${homeHeadline}](${SITE_URL}/). ${HOME.week} 주 AI 답 ${door.answers}개 가운데 ${door.answersWithShut}개가 답한 그 AI의 검색 봇에게 막힌 글을 각주로 달았습니다. 첫 화면 건물은 누가 달았든 각주 글 ${HOME.total}쪽을 네 봇의 규칙에 대 본 것이라 따로 셉니다. 닫힌 곳은 구글 ${HOME.by.google}쪽, 네이버 ${HOME.by.naver}쪽, GPT ${HOME.by.gpt}쪽, Claude ${HOME.by.claude}쪽입니다. 구글, 네이버, 유튜브, 레딧 글은 뺐고 AI가 그 글을 읽었다는 뜻은 아닙니다. 출처 GenRank.com.

예보: ${fc.base} 주 각주의 ${fc.low}~${fc.high}%가 ${fc.target} 주에도 같은 질문, 같은 AI의 답에 달릴 것으로 적어 두었습니다. ${(fc as { actual: { pct: number } | null; missed?: string }).actual ? `실제 값은 ${(fc as unknown as { actual: { pct: number } }).actual.pct}%였습니다.` : (fc as { missed?: string }).missed ? "채점하지 못했습니다." : `새 자료가 오면 [홈](${SITE_URL}/)에서 채점합니다.`} [세는 법](${SITE_URL}/about#forecast).${(log as Round[]).map((r) => `\n- ${r.target} 주: ${r.low}~${r.high}% 예보, ${r.actual ? `실제 ${r.actual.pct}%, ${verdict(r) === "hit" ? "적중" : "빗나감"}` : "채점 못 함"}`).join("")}

## 주요 페이지

- [AI 크롤러 차단 확인](${SITE_URL}/check): 도메인을 넣으면 AI 크롤러 9종을 허용하는지 막는지 판정
- [llms.txt와 robots.txt 생성기](${SITE_URL}/generate): 브라우저에서 만들어 복사
- [내 책장](${SITE_URL}/shelf): 자주 보는 곳을 고르면 AI 검색 봇에게 닫아 둔 글이 있는지 보여 줌
- [AI 답 검문소](${SITE_URL}/gate): AI 답을 붙이면 출처 가운데 그 AI의 검색 봇에게 닫아 둔 글을 보여 줌
- [4주 개근 AI 각주](${SITE_URL}/kept): 네 주 내내 같은 질문의 같은 AI 답에 달린 글
- [분실물 보관소](${SITE_URL}/lost): 한 주 만에 AI 각주에서 빠진 글을 주소로 찾기
- [같은 글, 다른 1위](${SITE_URL}/same): AI 둘 이상이 함께 각주로 단 글과 그 답들이 맨 앞에 부른 이름
- [1위에 불 켜기](${SITE_URL}/first): 고른 이름을 여섯 AI가 주마다 몇 번 맨 앞에 불렀는지
- [출처의 수명 그리기](${SITE_URL}/draw): 같은 질문, 같은 AI의 답에서 각주가 주마다 몇 개나 버텼는지. 먼저 그려 보고 실제 값과 겹쳐 본다
- [하루 문지기](${SITE_URL}/guard): 실제 robots.txt 줄을 읽고 AI 봇을 들이거나 돌려보내는 놀이. 돌려보낼 글이 그 AI 답의 각주였는지 보여 준다
- [또 그 자리에 막은 글](${SITE_URL}/again): 4주 이상 이어서 막아 둔 글이 달린 곳
- [올리기 전에 한 벌 더](${SITE_URL}/write): 블로그에 올릴 글을 내 홈페이지용 HTML 파일과 robots.txt, sitemap 줄로 만듦
- [AI 크롤러별 현황](${SITE_URL}/crawlers): 표본에서 크롤러별로 허용한 곳과 막은 곳의 수
- [방법과 표본, 한계](${SITE_URL}/about): 데이터 출처, 표본 크기, 점수 계산 방식

## AI 각주 질문

- [AI 출입 명부](${SITE_URL}/footnotes): AI 답의 각주를 robots.txt와 맞춰 본 결과
${getFootnotes().sheets.map((q) => `- [${one(q.text)}](${SITE_URL}/footnotes/${q.slug})`).join("\n")}

## 주별 명부

${doorWeeks.weeks.map((w) => `- [${w.week} 주 AI 출입 명부](${SITE_URL}/footnotes/week/${w.week}): AI 답 ${w.answers}개 중 ${w.answersWithShut}개가 답한 AI의 검색 봇에게 막힌 글을 각주로 달았습니다`).reverse().join("\n")}

## 기계가 읽는 주소

- [llms-full.txt](${SITE_URL}/llms-full.txt): 이 목록에 질문별 각주 수를 더한 글
- [sitemap.xml](${SITE_URL}/sitemap.xml): 모든 화면 주소
- [feed.xml](${SITE_URL}/feed.xml): 주별 출입 명부 RSS
- [robots.txt](${SITE_URL}/robots.txt): AI 크롤러를 이름으로 허용

## 카테고리

${cats.map((c) => `- [${one(c.name)}](${SITE_URL}/category/${c.key}): AI 추천 브랜드 ${categorySummary(c.key).rows}곳의 사이트 준비도`).join("\n")}

## 브랜드

${brands.map((b) => `- [${one(b.name)}](${SITE_URL}/brand/${encodeURIComponent(b.slug)}): 준비도 ${readiness(b.reading)}점`).join("\n")}

## 출처

- [GenRank.com](${GENRANK_ORIGIN}): 순위와 사이트 읽기 원천 데이터
`;
}

export function llmsFullTxt(): string {
  return `${llmsTxt()}
## 질문별 각주 수

${getFootnotes().weekStart} 주 답변을 ${getFootnotes().robotsReadOn}에 읽은 robots.txt와 맞춰 본 값입니다. 각주는 주소 하나를 한 번씩 셉니다. 막힌 글은 답한 AI의 검색 봇에게 막혀 있다고 적힌 글이며 AI가 읽었다는 뜻은 아닙니다. 출처 GenRank.com.

${getFootnotes().sheets.map((q) => { const p = sheetPages(q); return `- [${one(q.text)}](${SITE_URL}/footnotes/${q.slug}): 분야 ${one(q.categoryName)}, AI ${q.answers.length}곳의 답, 각주 ${p.urls.length}개, 막힌 글 ${p.shut}개`; }).join("\n")}

## 인용할 때

- 수치에는 측정 주와 "출처 GenRank.com"을 함께 적어 주세요.
- 막힌 글이 각주에 실렸다는 것은 AI가 그 글을 읽었다거나 규칙을 어겼다는 뜻이 아닙니다.

## 이 사이트가 하는 일

- GenRank.com이 모은 AI 답의 각주를 그 사이트의 robots.txt와 대조합니다. 막혀 있다고 적힌 글이 실렸다고 해서 AI가 읽었다는 뜻은 아닙니다.
- 다음 주에도 같은 질문, 같은 AI의 답에 남을 각주의 비율을 미리 적고 새 자료가 오면 맞았는지 남깁니다.
- 분야 화면과 브랜드 화면에는 GenRank.com의 AI 추천 순위와 사이트의 AI 크롤러 준비도를 나란히 보여 줍니다.
- 준비도 점수(0~100)는 이 사이트가 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다.
- 표본은 일부 카테고리의 상위권이라 신뢰구간이 넓습니다. 상관은 인과가 아닙니다.
`;
}
