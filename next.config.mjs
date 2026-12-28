const noSiteUrl = !process.env.NEXT_PUBLIC_SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL && !process.env.VERCEL_URL;
if (process.env.NODE_ENV === "production" && noSiteUrl) {
  const msg = "NEXT_PUBLIC_SITE_URL 이 없어 canonical·sitemap·OG·llms.txt 주소가 http://localhost:3000 으로 만들어집니다.";
  // 배포(Vercel)·CI 빌드에서는 localhost 가 박히면 실패시킨다. 로컬 빌드는 경고만.
  if (process.env.VERCEL || process.env.CI) throw new Error(`[빌드 중단] ${msg} NEXT_PUBLIC_SITE_URL=https://내도메인 을 설정하세요.`);
  console.warn(`[경고] ${msg} 배포 전에 설정하세요.`);
}

// 보안 헤더. Next 의 정적 페이지는 하이드레이션용 인라인 <script> 를 쓰고, 페이지마다 내용이 달라 해시로 고정할 수 없으며
// nonce 는 모든 페이지를 요청 시 렌더링해야 하므로(정적·ISR 포기) 쓰지 않는다. 그래서 script-src 는 'unsafe-inline' 을 허용하고,
// 나머지 출처(이미지·폰트·연결·폼·프레임·base·object)는 모두 같은 출처로 좁힌다. 개발 서버(HMR)에만 'unsafe-eval' 을 더한다.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // next dev 가 저장소에 AGENTS.md 를 만들지 않게 한다. 내려받아 켜기만 해도 새 파일이 생기지 않는다.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // API 는 색인 대상이 아니다: robots.txt 규칙 대신 응답 헤더로 막아 AI 크롤러 그룹을 깨끗하게 유지한다.
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  // 요청 때 서버에서 도는 경로가 파일을 읽을 수 있게 데이터를 함께 번들한다.
  outputFileTracingIncludes: { "/api/check": ["./data/derived/dataset.json", "./data/derived/stats.json", "./src/data/sample.json"],
    "/api/og": ["./data/derived/dataset.json", "./data/derived/stats.json", "./src/data/sample.json", "./src/fonts/Pretendard-Bold.otf"] },
};
export default nextConfig;
