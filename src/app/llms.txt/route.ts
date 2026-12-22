import { llmsTxt } from "@/lib/llms-body";

export const dynamic = "force-static";
// AI 가 읽기 좋도록 링크를 절대 주소로 내보낸다(빌드 시 SITE_URL·데이터 반영).
export function GET() {
  return new Response(llmsTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
