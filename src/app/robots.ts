import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/genrank";
import { AI_CRAWLERS } from "@/lib/readiness";

// 이 사이트 자체가 AI 크롤러에 열려 있어야 한다(자체 점검 로직으로 검증: src/lib/self.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // 주요 AI 크롤러 명시 허용. 봇은 자기 이름의 묶음만 따르고 * 묶음은 물려받지 않아 /api/ 제외를 여기에도 적는다
      { userAgent: [...AI_CRAWLERS.map((c) => c.ua), "Applebot-Extended"], allow: ["/", "/api/og"], disallow: ["/api/"] },
      // 공유 카드는 미리보기를 만드는 봇이 읽어야 해서 열어 둔다
      { userAgent: "*", allow: ["/", "/api/og"], disallow: ["/api/"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
