import type { MetadataRoute } from "next";
import { getBrands, getCategories, getDataset, isThinCategory } from "@/lib/data";
import { SITE_URL } from "@/lib/genrank";
import { getFootnotes } from "@/lib/footnotes/data";
import { getIssues } from "@/lib/footnotes/weeks-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(getDataset().meta.generated_at); // 데이터 기준 시각 (빌드 시각이 아님)
  return [
    { url: SITE_URL, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/check`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/generate`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/categories`, lastModified: now, priority: 0.7 },
    { url: `${SITE_URL}/crawlers`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: now, priority: 0.4 },
    { url: `${SITE_URL}/footnotes`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/write`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/preview`, lastModified: now, priority: 0.7 },
    ...getIssues().list.map((i) => ({ url: `${SITE_URL}/footnotes/week/${i.week.week}`, lastModified: now, priority: 0.5 })),
    ...getFootnotes().sheets.map((s) => ({ url: `${SITE_URL}/footnotes/${s.slug}`, lastModified: now, priority: 0.6 })),
    ...getCategories().filter((c) => !isThinCategory(c.key)).map((c) => ({ url: `${SITE_URL}/category/${c.key}`, lastModified: now, priority: 0.8 })),
    ...getBrands().map((b) => ({ url: `${SITE_URL}/brand/${encodeURIComponent(b.slug)}`, lastModified: now, priority: 0.6 })),
  ];
}
