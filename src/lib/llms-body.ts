import { getBrands, getCategories, getDataset, categorySummary, isThinCategory } from "./data";
import { getFootnotes } from "./footnotes/data";
import { readiness } from "./readiness";
import { HOME, homeHeadline } from "./home-headline";
import fc from "../../data/derived/forecast.json";
import log from "../../data/derived/forecast-ledger.json";
import { verdict, type Round } from "./footnotes/forecast";
import { SITE_URL, GENRANK_ORIGIN } from "./genrank";

const one = (s: string) => s.replace(/[\r\n\[\]()]+/g, " ").trim();

export function llmsTxt(): string {
  const m = getDataset().meta;
  const cats = getCategories().filter((c) => !isThinCategory(c.key));
  const brands = getBrands().filter((b) => b.reading).slice(0, 150);
  return `# AI에게 읽히는 사이트인가

> GenRank.com의 AI 추천 순위와 각 브랜드 사이트의 AI 크롤러 준비도(robots.txt, llms.txt, sitemap)를 함께 보여 주고, 내 사이트를 점검해 고칠 robots.txt와 llms.txt를 만들어 주는 도구. 순위 측정 주: ${m.week_start}.

## 첫 화면의 발견

[${homeHeadline}](${SITE_URL}/). ${HOME.week} 주 AI 답의 각주를 robots.txt와 맞춰 본 값이며 닫힌 곳은 구글 ${HOME.by.google}쪽, 네이버 ${HOME.by.naver}쪽, GPT ${HOME.by.gpt}쪽, Claude ${HOME.by.claude}쪽입니다. 구글, 네이버, 유튜브, 레딧 글은 뺐고 AI가 그 글을 읽었다는 뜻은 아닙니다. 출처 GenRank.com.

예보: ${fc.base} 주 각주의 ${fc.low}~${fc.high}%가 ${fc.target} 주에도 같은 질문, 같은 AI의 답에 달릴 것으로 적어 두었습니다. ${(fc as { actual: { pct: number } | null; missed?: string }).actual ? `실제 값은 ${(fc as unknown as { actual: { pct: number } }).actual.pct}%였습니다.` : (fc as { missed?: string }).missed ? "채점하지 못했습니다." : `새 자료가 오면 [홈](${SITE_URL}/)에서 채점합니다.`} [세는 법](${SITE_URL}/about#forecast).${(log as Round[]).map((r) => `\n- ${r.target} 주: ${r.low}~${r.high}% 예보, ${r.actual ? `실제 ${r.actual.pct}%, ${verdict(r) === "hit" ? "적중" : "빗나감"}` : "채점 못 함"}`).join("")}

## 주요 페이지

- [AI 크롤러 차단 확인](${SITE_URL}/check): 도메인을 넣으면 AI 크롤러 9종을 허용하는지 막는지 판정
- [llms.txt와 robots.txt 생성기](${SITE_URL}/generate): 브라우저에서 만들어 복사
- [올리기 전에 한 벌 더](${SITE_URL}/write): 블로그에 올릴 글을 내 홈페이지용 HTML 파일과 robots.txt, sitemap 줄로 만듦
- [AI 크롤러별 현황](${SITE_URL}/crawlers): 표본에서 크롤러별로 허용한 곳과 막은 곳의 수
- [방법과 표본, 한계](${SITE_URL}/about): 데이터 출처, 표본 크기, 점수 계산 방식

## AI 각주 질문

- [AI 출입 명부](${SITE_URL}/footnotes): AI 답의 각주를 robots.txt와 맞춰 본 결과
${getFootnotes().sheets.map((q) => `- [${one(q.text)}](${SITE_URL}/footnotes/${q.slug})`).join("\n")}

## 카테고리

${cats.map((c) => `- [${one(c.name)}](${SITE_URL}/category/${c.key}): AI 추천 상위 ${categorySummary(c.key).rows}개 브랜드의 사이트 준비도`).join("\n")}

## 브랜드

${brands.map((b) => `- [${one(b.name)}](${SITE_URL}/brand/${encodeURIComponent(b.slug)}): 준비도 ${readiness(b.reading)}점`).join("\n")}

## 출처

- [GenRank.com](${GENRANK_ORIGIN}): 순위와 사이트 읽기 원천 데이터
`;
}

export function llmsFullTxt(): string {
  return `${llmsTxt()}
## 이 사이트가 하는 일

- 같은 질문을 여러 AI에 매주 던져 집계한 GenRank.com 순위와, 해당 브랜드 사이트가 AI 크롤러에 열려 있는지를 나란히 보여 줍니다.
- 준비도 점수(0~100)는 이 사이트가 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다.
- 표본은 일부 카테고리의 상위권이라 신뢰구간이 넓습니다. 상관은 인과가 아닙니다.
`;
}
