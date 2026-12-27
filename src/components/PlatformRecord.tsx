import blogWeeks from "../../data/derived/blog-weeks.json";
import { PLATFORMS, type Platform } from "@/lib/footnotes/platforms";
import PlatformCells from "./PlatformCells";
import WatchLinks from "./WatchLinks";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";

const MODELS = [
  ["anthropic/claude-haiku-5.5", "Claude"],
  ["openai/gpt-6-luna", "GPT"],
  ["google/gemini-3.5-flash-lite", "Gemini"],
  ["serpapi/google-ai-overview", "구글 AI 개요"],
  ["serpapi/naver-ai-mode", "네이버 AI 탭"],
  ["serpapi/naver-ai-overview", "네이버 AI 브리핑"],
] as const;

const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;

/** 블로그처럼 빌려 쓰는 곳을 점검하면 robots.txt 고치기 대신 AI 별 각주 수를 보여 준다. */
export default function PlatformRecord({ platform }: { platform: Platform }) {
  const weeks = blogWeeks as unknown as { week: string; platforms: Record<string, Record<string, number>>; top?: Record<string, { slug: string; text: string }[]> }[];
  const name = PLATFORMS[platform].name;
  const rows = MODELS.map(([id, label]) => [label, weeks.reduce((n, w) => n + (w.platforms[platform]?.[id] ?? 0), 0)] as const);
  return (
    <section className="platform" data-testid="platform-record" aria-labelledby="pf-h">
      <h3 id="pf-h">{name}의 글은 어느 AI 답에 실렸나</h3>
      <PlatformCells name={name} sample={PLATFORMS[platform].sample} week={day(weeks[weeks.length - 1].week)} cells={MODELS.map(([id, label]) => ({ label, on: !!weeks[weeks.length - 1].platforms[platform]?.[id] }))} />
      <table>
        <thead><tr><th scope="col">AI</th><th scope="col">각주 수</th></tr></thead>
        <tbody>{rows.map(([label, n]) => <tr key={label} className={n ? undefined : "zero"}><th scope="row">{label}</th><td>{n.toLocaleString("ko-KR")}개</td></tr>)}</tbody>
      </table>
      <p className="hint">칸은 가장 최근 주, 표는 {day(weeks[0].week)} 주부터 {weeks.length}주 동안 같은 질문의 답에서 센 값이에요. {name}의 robots.txt는 서비스 회사가 정하기 때문에 글쓴이가 고칠 수 없어요. 어떤 AI에서 각주가 적거나 없는 까닭은 이 자료만으로는 알 수 없어요. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      <ul className="pf-q">{(weeks[weeks.length - 1].top?.[platform] ?? []).map((q) => <li key={q.slug}><a href={genrankQuestionUrl(q.slug)} rel="noopener">GenRank.com 질문: {q.text}</a></li>)}</ul>
      <h3>지금 할 일</h3>
      <p>AI가 읽었으면 하는 글은 robots.txt를 직접 정할 수 있는 곳에도 올려 두고 그 주소를 점검해 보세요. 실린다는 보장은 없어요.</p>
      {(platform === "naverblog" || platform === "youtube") && <WatchLinks host={PLATFORMS[platform].sample} />}
    </section>
  );
}
