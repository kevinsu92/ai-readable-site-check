const noSiteUrl = !process.env.NEXT_PUBLIC_SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL && !process.env.VERCEL_URL;
if (process.env.NODE_ENV === "production" && noSiteUrl) {
  const msg = "NEXT_PUBLIC_SITE_URL 이 없어 canonical·sitemap·OG·llms.txt 주소가 http://localhost:3000 으로 만들어집니다.";
  // 배포(Vercel)·CI 빌드에서는 localhost 가 박히면 실패시킨다. 로컬 빌드는 경고만.
  if (process.env.VERCEL || process.env.CI) throw new Error(`[빌드 중단] ${msg} NEXT_PUBLIC_SITE_URL=https://내도메인 을 설정하세요.`);
  console.warn(`[경고] ${msg} 배포 전에 설정하세요.`);
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // API 는 색인 대상이 아니다: robots.txt 규칙 대신 응답 헤더로 막아 AI 크롤러 그룹을 깨끗하게 유지한다.
  async headers() {
    return [{ source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  // /api/check 만 서버리스(동적), 나머지는 전부 빌드 타임 정적 생성.
  // 점검 결과를 GenRank 브랜드와 연결하려고 /api/check 에 데이터 파일을 함께 번들한다.
  outputFileTracingIncludes: { "/api/check": ["./data/derived/dataset.json", "./data/derived/stats.json", "./src/data/sample.json"],
    "/api/og": ["./data/derived/dataset.json", "./data/derived/stats.json", "./src/data/sample.json", "./src/fonts/Pretendard-Bold.otf"] },
};
export default nextConfig;
