"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [["/footnotes", "막았는데 실림"], ["/write", "올리기 전에"], ["/gate", "답 검문"], ["/preview", "이 줄 올리면"], ["/check", "내 사이트 점검"]] as const;

/** 주요 메뉴. 지금 보는 화면 하나만 색으로 알린다. */
export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="주요 메뉴">
      {ITEMS.map(([href, name]) => <Link key={href} href={href} prefetch={false} aria-current={path === href ? "page" : undefined}>{name}</Link>)}
    </nav>
  );
}
