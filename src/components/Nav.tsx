"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [["/footnotes", "막았는데 실림"], ["/write", "올리기 전에"], ["/gate", "답 검문"], ["/preview", "이 줄 올리면"], ["/check", "내 사이트 점검"]] as const;

/** 느린 통신에서 누른 메뉴에 여는 중임을 표시한다. 바로 열리면 보이지 않는다(CSS 에서 늦게 나타난다). */
function Waiting() {
  return useLinkStatus().pending ? <span className="nav-wait" role="status"><span className="sr">여는 중</span></span> : null;
}

/** 주요 메뉴. 지금 보는 화면 하나만 색으로 알린다. */
export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="주요 메뉴">
      {ITEMS.map(([href, name]) => <Link key={href} href={href} prefetch={false} aria-current={path === href ? "page" : undefined}>{name}<Waiting /></Link>)}
    </nav>
  );
}
