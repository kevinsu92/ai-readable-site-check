import { OG, PAGES } from "@/lib/page-meta";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/genrank";
import SelfBadge from "@/components/SelfBadge";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: PAGES["/"].title, template: "%s | AI에게 읽히는 사이트인가" },
  description: PAGES["/"].description,
  openGraph: OG,
  twitter: { card: "summary_large_image" },
  // 검색 도구의 소유 확인 값. 환경 변수가 없으면 태그를 넣지 않는다.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.NAVER_SITE_VERIFICATION ? { "naver-site-verification": process.env.NAVER_SITE_VERIFICATION } : {},
  },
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
        <link rel="alternate" type="application/rss+xml" title="주별 출입 명부" href="/feed.xml" />
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <header className="top">
          <Link href="/" prefetch={false} className="brand">AI에게 읽히는 사이트인가</Link>
          <nav aria-label="주요 메뉴">
            <Link href="/footnotes" prefetch={false}>막았는데 실림</Link>
            <Link href="/write" prefetch={false}>올리기 전에</Link>
            <Link href="/gate" prefetch={false} className="do">답 검문</Link>
            <Link href="/preview" prefetch={false}>이 줄 올리면</Link>
            <Link href="/check" prefetch={false} className="do">내 사이트 점검</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <SelfBadge />
          <p>
            순위와 사이트 읽기 데이터 출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>. 준비도 점수는 이 앱이 공개 값으로 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다. 특정 브랜드를 보증하지 않습니다.
          </p>
          <p><Link href="/categories">카테고리</Link>{" "}<Link href="/crawlers">크롤러별 차단 현황</Link>{" "}<Link href="/generate">파일 생성기</Link>{" "}<Link href="/shelf">내 책장</Link>{" "}<Link href="/about">방법과 출처</Link>{" "}<a href="/robots.txt">robots.txt</a>{" "}<a href="/sitemap.xml">sitemap.xml</a>{" "}<a href="/llms.txt">llms.txt</a>{" "}<a href="https://github.com/kevinsu92/ai-readable-site-check" rel="noopener">GitHub 저장소</a>{" "}<a href="https://github.com/kevinsu92/ai-readable-site-check/issues/new?template=feedback.md" rel="noopener">헷갈린 곳 알려 주기</a></p>
        </footer>
      </body>
    </html>
  );
}
