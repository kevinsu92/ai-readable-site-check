import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/genrank";
import { AI_CRAWLERS } from "@/lib/readiness";

// 이 사이트 자체가 AI 크롤러에 열려 있어야 한다(자체 점검 로직으로 검증: src/lib/self.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // 주요 AI 크롤러 명시 허용 (/api/ 는 X-Robots-Tag 로 색인 제외 — next.config.mjs)
      { userAgent: [...AI_CRAWLERS.map((c) => c.ua), "Applebot-Extended"], allow: "/" },
      // 공유 카드는 미리보기를 만드는 봇이 읽어야 해서 열어 둔다
      { userAgent: "*", allow: ["/", "/api/og"], disallow: ["/api/"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
