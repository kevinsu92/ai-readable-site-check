import type { MetadataRoute } from "next";
import { getBrands, getCategories, getDataset, isThinCategory } from "@/lib/data";
import { SITE_URL } from "@/lib/genrank";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(getDataset().meta.generated_at); // 데이터 기준 시각 (빌드 시각이 아님)
  return [
    { url: SITE_URL, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/check`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/generate`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/categories`, lastModified: now, priority: 0.7 },
    { url: `${SITE_URL}/crawlers`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: now, priority: 0.4 },
    ...getCategories().filter((c) => !isThinCategory(c.key)).map((c) => ({ url: `${SITE_URL}/category/${c.key}`, lastModified: now, priority: 0.8 })),
    ...getBrands().map((b) => ({ url: `${SITE_URL}/brand/${encodeURIComponent(b.slug)}`, lastModified: now, priority: 0.6 })),
  ];
}
