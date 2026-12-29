import { aiName } from "@/lib/ai-name";
import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs, JsonLd } from "@/components/ui";
import KeptFilter from "@/components/KeptFilter";
import { pageMeta, PAGES } from "@/lib/page-meta";
import { genrankQuestionUrl, genrankSourcesUrl, SITE_URL, GENRANK_ORIGIN } from "@/lib/genrank";
import { day, kept, shortPath, type Kept } from "@/lib/footnotes/kept";

const title = "4주 개근 AI 각주";
const description = `${day(kept.weeks[0])}부터 ${day(kept.weeks[3])} 주까지 네 번 모두 같은 질문의 같은 AI 답에 달린 각주 ${kept.items.length}개의 기록이에요.`;
export const metadata: Metadata = pageMeta("/kept");

export default function KeptPage() {
  const by = new Map<string, Kept[]>();
  for (const i of kept.items) by.set(i.slug, [...(by.get(i.slug) ?? []), i]);
  const anchored = new Set<string>();
  const anchor = (i: Kept) => (anchored.has(i.domain) ? undefined : (anchored.add(i.domain), `d-${i.domain}`));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: PAGES["/kept"].title, description: PAGES["/kept"].description, inLanguage: "ko", url: `${SITE_URL}/kept`, isBasedOn: GENRANK_ORIGIN }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: title }]} />
      <h1>12월에 4주 내내 안 빠진 각주</h1>
      <p className="who">블로그나 쇼핑몰 홈페이지 배포 전날이라면, 내 글이 아래에 있는지 찾아보세요.</p>
      <p>{description} {day(kept.weeks[3])} 주 각주 {kept.total.toLocaleString("ko-KR")}개 가운데 남은 것이에요.</p>
      <p className="hint">AI의 답은 주마다 바뀌어요. 여기 있다고 더 좋은 글이라는 뜻은 아니고 순위도 아니에요. 질문 42개만 본 표본이에요. 이번 주 상태는 <Link href="/">첫 화면</Link>에서 봐요. 원문: <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
      <KeptFilter />
      {[...by.values()].map((items) => (
        <section key={items[0].slug} data-kept>
          <h2>{items[0].question}</h2>
          <p className="kept-src tap"><a href={genrankQuestionUrl(items[0].slug)} rel="noopener">GenRank.com 이 질문</a></p>
          <ul className="kept">
            {items.map((i) => (
              <li key={i.id} id={anchor(i)} data-url={i.url.toLowerCase().replace("://www.", "://")}>
                <Link href={`/kept/${i.id}`} prefetch={false}><b>{i.domain}</b> {aiName(i.ai)}<small>{shortPath(i.url)}</small></Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
