import { SITE_URL } from "@/lib/genrank";
import { fmtReadRange } from "@/lib/date";
import Link from "next/link";
import { SOURCE_LABEL, formatWeek, genrankSourcesUrl } from "@/lib/genrank";
import { getDataset } from "@/lib/data";

export { Badge } from "./Badge";

/** 모든 데이터 블록 아래에 붙는 출처 표기 */
export function SourceNote({ href, label, what, linkText, week, read }: { href?: string; label?: string; linkText?: string; what?: "rank" | "reading"; week?: string; /** 새로 읽은 사이트의 읽은 날. 모르면 null */ read?: string | null }) {
  const m = getDataset().meta;
  return (
    <p className="source">
      <a href={href ?? genrankSourcesUrl()} rel="noopener" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>
        {linkText ?? SOURCE_LABEL}
      </a>
      {", "}
      {what === "reading" ? (read === null ? "GenRank에서 새로 읽은 값" : `사이트 읽기 측정 ${fmtReadRange(read ?? m.reading_measured)}`) : `${week ? "" : "저장 조사, "}순위 측정 ${formatWeek(week ?? m.week_start)}`}
      {label ? `, ${label}` : ""}
      {m.sample ? ", 가상 샘플 데이터" : ""}
    </p>
  );
}

export function SampleBanner() {
  if (!getDataset().meta.sample) return null;
  return (
    <p className="banner" role="note">
      지금 보이는 숫자는 <strong>가상 샘플</strong>입니다. 수집 스크립트를 실행하면 실제 GenRank 데이터로 바뀝니다.
    </p>
  );
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="현재 위치" className="crumbs">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, ...(it.href ? { item: it.href === "/" ? SITE_URL : `${SITE_URL}${it.href}` } : {}) })) }} />
      {items.map((it, i) => (
        <span key={i}>
          {it.href ? <Link prefetch={false} href={it.href}>{it.label}</Link> : it.label}
          {i < items.length - 1 ? " / " : ""}
        </span>
      ))}
    </nav>
  );
}
