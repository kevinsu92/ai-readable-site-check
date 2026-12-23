import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/genrank";
import SelfBadge from "@/components/SelfBadge";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AI에게 읽히는 사이트인가: AI 추천 순위와 크롤러 준비도", template: "%s | AI에게 읽히는 사이트인가" },
  description:
    "AI가 추천하는 브랜드는 AI 크롤러에게 사이트를 열어 두었을까? GenRank.com 순위와 robots.txt, llms.txt, sitemap 준비도를 나란히 보고, 내 사이트를 점검해 고칠 파일을 바로 복사하세요.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "AI에게 읽히는 사이트인가" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F6F2EA" }, { media: "(prefers-color-scheme: dark)", color: "#14130F" }],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard 동적 서브셋(unicode-range): 화면에 쓰는 글자 조각만 내려받는다 */}
        <link rel="stylesheet" href="/fonts/pretendard/pretendard.css" />
      </head>
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <header className="top">
          <Link href="/" className="brand">AI에게 읽히는 사이트인가</Link>
          <nav aria-label="주요 메뉴">
            <Link href="/check">도메인 점검</Link>
            <Link href="/categories">카테고리</Link>
            <Link href="/crawlers">크롤러별 차단 현황</Link>
            <Link href="/generate">생성기</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <SelfBadge />
          <p>
            순위와 사이트 읽기 데이터 출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>. 준비도 점수는 이 앱이 공개 값으로 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다. 특정 브랜드를 보증하지 않습니다.
          </p>
          <p><Link href="/about">방법과 출처</Link>{" "}<a href="/robots.txt">robots.txt</a>{" "}<a href="/sitemap.xml">sitemap.xml</a>{" "}<a href="/llms.txt">llms.txt</a></p>
        </footer>
      </body>
    </html>
  );
}
