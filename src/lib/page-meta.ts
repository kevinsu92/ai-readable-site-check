// 모든 주소의 title, description, canonical, openGraph 를 이 파일 하나에서 만든다. page.tsx 는 자료를 읽어 아래 함수에 넘기기만 한다.
// 주소가 고정된 화면은 PAGES 표와 pageMeta, 값에 따라 늘어나는 화면은 brandMeta, categoryMeta, questionMeta, weekMeta, keptMeta, checkMeta 다.
// page-meta.test.ts 는 겹치거나 빠진 주소를, evidence.test.ts 는 함수마다 채워지는 값을 본다.
import type { Metadata } from "next";
import { HOME, homeHeadline } from "./home-headline.ts";
import { brandTitle } from "./brand-meta.ts";
import { cardImage } from "./cards.ts";
import { categoryLabel } from "./labels.ts";

// 페이지가 openGraph 를 따로 정하면 layout 의 값이 통째로 바뀌므로 공통 값을 여기서 나눠 쓴다.
export const OG = { type: "website", locale: "ko_KR", siteName: "AI에게 읽히는 사이트인가" } as const;

export interface PageMeta { title: string; description: string; image: string }

export const PAGES = {
  "/": {
    title: homeHeadline,
    description: `내 사이트를 AI 검색 봇이 읽을 수 있는지 점검해 고칠 파일을 받아 가세요. ${HOME.week} 주 AI 답 각주에서 구글, 네이버, 유튜브, 레딧 글을 뺀 ${HOME.total}쪽 중 ${HOME.shut}쪽은 구글, 네이버, GPT, Claude 검색 봇 중 하나 이상에게 닫혀 있었어요. 데이터 GenRank.com.`,
    image: "/opengraph-image",
  },
  "/check": {
    title: "AI 크롤러 차단 확인: 내 사이트의 GPTBot과 ClaudeBot 점검",
    description: "도메인만 넣으면 GPTBot, ClaudeBot, Google-Extended 같은 AI 크롤러가 내 사이트를 읽을 수 있는지 robots.txt와 llms.txt, sitemap으로 점검하고, 바로 복사할 수정안을 드립니다.",
    image: "/card/check",
  },
  "/write": {
    title: "올리기 전에 한 벌 더: 블로그 글을 AI가 읽을 수 있는 내 홈페이지에도",
    description: "블로그에 올리기 전의 글을 붙여 넣으면, 같은 질문에 Claude와 GPT가 각주로 단 글 제목을 보여 주고 홈페이지용 HTML과 robots.txt, sitemap 줄을 만들어요. 출처 GenRank.com.",
    image: "/card/write",
  },
  "/preview": {
    title: "robots.txt 이 줄을 올리면, AI 각주에 어떻게 보일까",
    description: "검색용 AI 봇을 막는 줄을 켜고 끄면 최근 AI 답의 어느 각주에 '막았는데 실림' 도장이 찍히는지 바로 보여 줘요. 출처 GenRank.com.",
    image: "/card/preview",
  },
  "/footnotes": {
    title: "AI 출입 명부, 막아 둔 글이 AI 각주에 있었어요",
    description: "AI 답변이 단 각주를 사이트의 robots.txt와 대조해, 검색용 봇에게 막혀 있다고 적힌 주소가 각주에 실린 곳을 보여 줘요.",
    image: "/footnotes/opengraph-image",
  },
  "/kept": {
    title: "4주 개근 AI 각주, 네 번 모두 남은 글",
    description: "12월 6일부터 27일 주까지 같은 질문의 같은 AI 답에 네 번 모두 달린 각주의 기록이에요. 내 글이 있으면 기록 주소를 복사해 가세요. 출처 GenRank.com.",
    image: "/card/kept",
  },
  "/again": {
    title: "4주 넘게 이어서 막은 글이 달린 자리",
    description: "같은 질문의 같은 AI 답에 4주 이상 이어서, 그 AI의 검색 봇을 막아 둔 글이 각주로 달린 곳을 보여 줘요. 글은 주마다 달라질 수 있어요. 출처 GenRank.com.",
    image: "/card/again",
  },
  "/shelf": {
    title: "내 책장: AI에게 닫아 둔 칸",
    description: "자주 보는 곳을 고르면 이번 주 AI 답의 각주에 실린 그곳의 글이 AI 네 곳의 검색 봇에게 닫혀 있는지 덧문으로 보여 줘요. 고른 곳은 브라우저에만 남아요. 출처 GenRank.com.",
    image: "/card/shelf",
  },
  "/gate": {
    title: "AI 답 검문소: 출처의 문부터 확인해요",
    description: "복사한 AI 답을 붙이면 그 AI의 검색 봇에게 오지 말라고 적어 둔 글을 출처로 댔는지 보여 줘요. 답의 글은 브라우저에 남고 주소의 robots.txt만 읽어요. 견본 출처 GenRank.com.",
    image: "/card/gate",
  },
  "/same": {
    title: "같은 글을 각주로 달고도 1위가 갈린 AI 답",
    description: "AI 둘 이상이 함께 각주로 단 글을 놓고, 그 답들이 맨 앞에 부른 이름을 하나씩 열어 봐요. 내 사이트 주소로 내 글도 찾을 수 있어요. 출처 GenRank.com.",
    image: "/card/same",
  },
  "/first": {
    title: "내가 믿는 곳, AI는 몇 번 1위로 불렀을까",
    description: "질문에서 이름 하나를 고르면 여섯 AI가 주마다 맨 앞에 그 이름을 부른 답에만 불이 켜져요. 같은 AI도 다음 주에는 자주 바꿔 불러요. 출처 GenRank.com.",
    image: "/card/first",
  },
  "/draw": {
    title: "AI가 단 출처 100개, 3주 뒤 몇 개 남을까: 답을 보기 전에 그려 보기",
    description: "AI 답에 달린 출처가 주마다 얼마나 남는지 창 100개를 켜고 끄며 먼저 그려 보고 실제 네 주 기록과 겹쳐 봐요. 출처 GenRank.com.",
    image: "/card/draw",
  },
  "/guard": {
    title: "오늘은 내가 AI 봇의 문지기: robots.txt 읽고 들이거나 돌려보내기",
    description: "실제 사이트의 robots.txt 한 줄을 읽고 찾아온 AI 봇을 들일지 돌려보낼지 정하는 짧은 놀이예요. 돌려보냈을 글이 AI 답의 출처였는지 마지막에 알려 줘요. 출처 GenRank.com.",
    image: "/card/guard",
  },
  "/lost": {
    title: "AI 각주 분실물 보관소: 한 주 만에 빠진 글",
    description: "지난주 AI 답의 각주였다가 이번 주 같은 질문에는 다시 달리지 않은 글을 맡아 두고, 내 사이트 주소로 찾을 수 있어요. 출처 GenRank.com.",
    image: "/card/lost",
  },
  "/generate": {
    title: "llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기",
    description: "AI 크롤러(GPTBot, ClaudeBot, Google-Extended 등)를 허용하는 robots.txt와 AI가 읽을 페이지를 안내하는 llms.txt를 브라우저에서 바로 만들어 복사하세요.",
    image: "/card/generate",
  },
  "/crawlers": {
    title: "AI 크롤러별 허용과 차단 현황, GPTBot과 ClaudeBot 표본 집계",
    description: "AI 답변에 오른 브랜드 사이트 표본에서 GPTBot, ClaudeBot, Google-Extended 등 AI 크롤러를 허용하거나 차단한 곳의 수를 95% 신뢰구간과 함께 보여 줍니다. 출처 GenRank.com.",
    image: "/card/crawlers",
  },
  "/categories": {
    title: "카테고리별 AI 크롤러 열림 점수, 상위권과 하위권 비교",
    description: "GenRank.com 카테고리별로 AI 추천 상위권과 하위권 브랜드 사이트의 AI 크롤러 열림 점수를 비교하고, 브랜드를 이름이나 도메인으로 찾을 수 있습니다.",
    image: "/card/categories",
  },
  "/about": {
    title: "방법과 표본, 한계",
    description: "데이터 출처(GenRank.com), 표본 크기와 95% 신뢰구간, 준비도 점수 계산 방식, 한계와 갱신 주기.",
    image: "/card/about",
  },
} satisfies Record<string, PageMeta>;

export function pageMeta(path: keyof typeof PAGES, over: { description?: string } = {}): Metadata {
  const p = PAGES[path];
  const description = over.description ?? p.description;
  const images = [{ url: p.image, width: 1200, height: 630, alt: path === "/" ? `AI 답 각주 ${HOME.total}쪽 중 검색 봇에게 문을 닫은 ${HOME.shut}쪽` : p.title }];
  return { ...(path !== "/" && { title: p.title }), description, alternates: { canonical: path }, openGraph: { ...OG, url: path, title: p.title, description, images } };
}

export function articleMeta(path: string, title: string, description: string, images?: { url: string; width: number; height: number; alt: string }[]): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { ...OG, type: "article", title, description, url: path, ...(images && { images }) } };
}

/** /brand/{브랜드}. score 는 본문과 같은 준비도 점수, measured 는 사이트 읽기 측정이 있는지 */
export function brandMeta(b: { name: string; slug: string; top: { rank: number } | undefined; names: (string | undefined)[]; measured: boolean; score: number | null }): Metadata {
  const title = brandTitle(b.name, b.top, b.names);
  const cat = b.names.some(Boolean) ? categoryLabel(...b.names) : undefined;
  const description = b.measured
    ? `${b.name} 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태와 AI 추천 순위${b.score !== null ? `, GenRank가 읽은 값으로 이 앱이 계산한 준비도 ${b.score}점` : ""}. 출처 GenRank.com.`
    : `${b.name}의 AI 추천 순위${cat ? `(${cat})` : ""}. 사이트 읽기 측정은 아직 없습니다. 출처 GenRank.com.`;
  const meta = articleMeta(`/brand/${encodeURIComponent(b.slug)}`, title, description);
  // 사이트 이름을 덧붙여 60자를 넘으면 페이지 제목만 쓴다
  return `${title} | ${OG.siteName}`.length > 60 ? { ...meta, title: { absolute: title } } : meta;
}

/** /category/{분야}. 표본이 적은 분야(thin)는 noindex */
export function categoryMeta(c: { key: string; name: string; thin: boolean; rows: number; measured: number; topAvg: number | null; bottomAvg: number | null }): Metadata {
  const title = c.thin ? `${c.name} AI 추천 브랜드의 AI 크롤러 준비도` : `${c.name} AI 추천 브랜드 ${c.rows}곳, AI 크롤러에 열려 있을까`;
  const description = `AI가 ${c.name} 카테고리에서 추천한 브랜드 ${c.measured === c.rows ? `${c.rows}곳의` : `${c.rows}곳 중 ${c.measured}곳의`} robots.txt, llms.txt, sitemap 상태를 모았습니다. 상위권 평균 ${c.topAvg ?? "—"}점이고 하위권 평균 ${c.bottomAvg ?? "—"}점입니다. 출처 GenRank.com.`;
  return { ...articleMeta(`/category/${c.key}`, title, description), ...(c.thin ? { robots: { index: false, follow: true } } : {}) };
}

/** /footnotes/{질문}. 질문을 앞에 두고 이 화면에서 센 수만 적는다. 화면의 JSON-LD 도 같은 글을 쓴다 */
export function questionText(q: { question: string; week: string; answers: number; footnotes: number; shut: number }) {
  return {
    title: `${q.question} AI 답의 각주 ${q.footnotes}개`,
    description: `${q.week} 주 AI ${q.answers}곳이 "${q.question}"에 답하며 단 각주 ${q.footnotes}개를 robots.txt와 맞춰 봤어요. ` + (q.shut ? `${q.shut}개는 답한 AI의 검색 봇에게 막혀 있다고 적힌 글이에요.` : "답한 AI의 검색 봇에게 막혀 있다고 확인된 글은 없었어요.") + " 출처 GenRank.com.",
  };
}
export const questionMeta = (slug: string, text: ReturnType<typeof questionText>): Metadata => articleMeta(`/footnotes/${slug}`, text.title, text.description);

/** /footnotes/week/{주}. label 은 "12월 27일 주" 꼴 */
export function weekMeta(w: { week: string; label: string; answers?: number; shutAnswers?: number; hasDiff: boolean }): Metadata {
  const title = `${w.label} AI 출입 명부, 막힌 글을 단 답${w.shutAnswers !== undefined ? ` ${w.shutAnswers}개` : ""}`;
  const description = `${w.label}의 AI 답${w.answers !== undefined ? ` ${w.answers}개 중 ${w.shutAnswers}개가` : "이"} 그 AI의 검색 봇에게 막혀 있다고 적힌 글을 각주로 달았어요. ${w.hasDiff ? "새로 실린 글, 계속 실린 글, 빠진 글을 나눠 적었어요. " : ""}출처 GenRank.com.`;
  return articleMeta(`/footnotes/week/${w.week}`, title, description, cardImage(`week-${w.week}`));
}

/** /kept/{글} */
export const keptMeta = (k: { id: string; domain: string; question: string; ai: string }): Metadata =>
  articleMeta(`/kept/${k.id}`, `${k.domain} 글의 4주 개근 기록`, `"${k.question}" 질문의 ${k.ai} 답에 네 번 모두 각주로 달린 글이에요.`);

/** /check?domain={도메인}. 사람마다 다른 결과라 색인하지 않고, 공유 그림만 도메인마다 만든다 */
export function checkMeta(domain: string, probe: boolean): Metadata {
  // 시뮬레이션을 끈 링크(probe=0)는 공유 카드를 그릴 때도 AI 봇 요청을 보내지 않는다.
  const img = `/api/og?domain=${encodeURIComponent(domain)}${probe ? "&probe=1" : ""}`;
  const title = `${domain} AI 크롤러 점검 결과`;
  const description = `${domain}의 robots.txt와 llms.txt, sitemap을 읽어 AI 크롤러가 들어올 수 있는지 점검한 결과입니다.`;
  return { ...pageMeta("/check"), title, description, openGraph: { ...OG, url: `/check?domain=${encodeURIComponent(domain)}`, title, description, images: [{ url: img, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", images: [img] }, robots: { index: false } };
}
