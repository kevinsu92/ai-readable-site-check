// 점검 항목마다 '무엇이 문제 / 왜 중요 / 이렇게 고치기' 3단 문구와, 코딩 에이전트에 붙여 넣을 수정 지시문(프롬프트)을 만든다.
// 문구는 한 문장 한 메시지, 쇼핑몰·블로그 운영자가 이해할 말로 쓴다.

export const GUIDE: Record<string, { why: string; how: string }> = {
  robots: {
    why: "robots.txt 는 AI 크롤러에게 ‘들어와도 되는지’를 알리는 첫 파일이에요. 없거나 읽히지 않으면 봇마다 해석이 달라질 수 있어요.",
    how: "사이트 맨 위 주소(예: 내사이트.com/robots.txt)에 파일을 올리세요. 아래 ‘지금 할 일’의 복사본을 그대로 쓰면 돼요.",
  },
  crawlers: {
    why: "홈(/)을 막으면 그 봇은 사이트 대부분을 읽지 못해요. 일부 경로만 열어 둔 경우도 홈과 상품 페이지는 읽히지 않을 수 있어요.",
    how: "AI 답변에 나오고 싶은 봇은 robots.txt 에서 Disallow: / 줄을 지우거나 Allow: / 로 바꾸세요. 학습만 막고 싶다면 GPTBot이나 ClaudeBot 같은 학습용 봇만 막으세요.",
  },
  sitemap: {
    why: "sitemap.xml 은 사이트의 페이지 목록이에요. 있으면 봇이 새 페이지를 빨리 찾을 수 있어요.",
    how: "sitemap.xml 을 만들고, robots.txt 맨 아래에 Sitemap: https://내사이트.com/sitemap.xml 줄을 넣으세요.",
  },
  llms: {
    why: "llms.txt 는 AI에게 사이트를 소개하는 안내 파일이에요. 이 파일이 있다고 인용이 늘었다는 증거는 아직 없어요(SE Ranking 분석 등). 다만 만들기 쉽고 해가 된다는 증거도 없어요.",
    how: "제목, 소개 한 줄, 주요 페이지 링크 목록을 적어 내사이트.com/llms.txt 로 올리세요. 아래 초안을 고쳐 쓰면 돼요.",
  },
  server: {
    why: "robots.txt 에서 허용해도 방화벽이나 CDN이 AI 봇 요청을 거절하면 봇은 들어오지 못해요. 선언과 실제 응답이 다를 수 있어요.",
    how: "호스팅이나 CDN의 봇 차단 설정(WAF, 봇 관리)에서 GPTBot, ClaudeBot 같은 봇을 허용 목록에 넣을 수 있는지 확인하세요.",
  },
  https: {
    why: "https 가 아니면 브라우저와 많은 봇이 경고하거나 접속을 피해요.",
    how: "호스팅 업체에서 SSL 인증서를 켜고 http 주소를 https 로 연결(리다이렉트)하세요.",
  },
};

export interface PromptInput {
  host: string;
  score: number | null;
  label: string;
  items: { text: string; tone: string }[];
  todo: string;
  robotsFix: string;
  robotsMode?: "merged" | "new" | "append";
  llmsFix: string;
  needsLlmsInput?: boolean;
}

/** 코딩 에이전트(Claude Code, Cursor 등)에 붙여 넣는 수정 지시문. 점검 요약 + 고칠 파일 전문을 담는다. */
export function buildAgentPrompt(i: PromptInput): string {
  const problems = i.items.filter((x) => x.tone === "bad" || x.tone === "warn").map((x) => `- ${x.text}`);
  const robots = i.robotsFix.trim();
  return [
    `내 사이트 ${i.host} 를 AI 크롤러가 읽을 수 있도록 고쳐 줘.`,
    "",
    `[점검 결과] ${i.score === null || i.score === undefined ? "준비도 측정 못 함" : `준비도 ${i.score}점`} (${i.label}). 점검 도구: AI에게 읽히는 사이트인가.`,
    problems.length ? "고쳐야 할 것:" : "고칠 것은 크게 없지만 아래 파일을 확인해 줘.",
    ...problems,
    `가장 먼저 할 일: ${i.todo}`,
    "",
    "[할 일]",
    !robots ? "1. robots.txt 요청이 서버 오류(5xx) 없이 열리게 원인을 찾아 고쳐 줘. 파일 내용은 비우거나 바꾸지 마."
      : i.robotsMode === "append"
      ? "1. 기존 robots.txt 는 덮어쓰지 말고 아래 줄만 덧붙여 줘. 이미 막아 둔 경로(관리자나 결제 페이지 같은 곳)는 지우지 말고, 모든 봇(*)에게 막은 경로는 새 묶음에도 적어 줘."
      : "1. 사이트 최상위(웹 루트)의 robots.txt 를 아래 내용에 맞춰 줘. 그 전에 지금 파일과 비교하고, 이미 막아 둔 경로(관리자나 결제 페이지 같은 곳)는 지우지 마.",
    "2. llms.txt 가 없으면 아래 초안을 올려 줘" + (i.needsLlmsInput ? " (‘여기에 …’ 안내 줄은 사이트를 한 문장으로 소개하는 글로 바꿔 줘)." : "."),
    "3. 끝나면 https://" + i.host + "/robots.txt 가 200 으로 열리는지 확인해 줘.",
    "",
    ...(robots ? ["----- robots.txt -----", robots, ""] : []),
    "----- llms.txt -----",
    i.llmsFix.trim(),
  ].join("\n");
}
