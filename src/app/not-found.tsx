import type { Metadata } from "next";
import Link from "next/link";
import { Empty } from "@/components/ui";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다",
  description: "주소가 바뀌었거나 이 주에 수집되지 않은 항목입니다. 홈이나 내 사이트 점검으로 이동하세요.",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <Empty title="찾을 수 없는 페이지입니다." h1>
      <p>주소가 바뀌었거나 이 주에 수집되지 않은 항목일 수 있어요.</p>
      <p><Link className="btn" href="/">처음으로</Link> <Link className="btn ghost" href="/check">내 사이트 점검</Link></p>
    </Empty>
  );
}
