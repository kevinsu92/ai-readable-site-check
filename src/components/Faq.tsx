import { JsonLd } from "./ui";

export interface FaqItem { q: string; a: string }

/** 화면에 보이는 질문·답과 FAQPage JSON-LD 를 같은 데이터에서 만든다(둘이 어긋나지 않게). */
export function Faq({ id = "faq", title = "점검 전에 많이 묻는 것", items }: { id?: string; title?: string; items: FaqItem[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: "ko", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }} />
      {items.map((i) => (
        <details key={i.q} className="faqitem">
          <summary>{i.q}</summary>
          <p>{i.a}</p>
        </details>
      ))}
    </section>
  );
}

export const FAQ_BLOCKED: FaqItem = {
  q: "AI 크롤러를 차단했는지 어떻게 확인하나요?",
  a: "사이트의 /robots.txt 를 열어 User-agent: GPTBot 같은 줄 아래에 Disallow: / 가 있는지 봅니다. 이 사이트의 점검 기능은 GPTBot, ClaudeBot, Google-Extended를 비롯한 9종을 자동으로 판정합니다. 다만 서버가 자동 접속 자체를 403 등으로 막는 경우는 robots.txt 만으로 알 수 없습니다.",
};
export const FAQ_LLMS: FaqItem = {
  q: "llms.txt는 무엇이고 어떻게 만드나요?",
  a: "llms.txt 는 사이트 루트에 두는 마크다운 파일로, 사이트 이름과 한 줄 소개, 그리고 주요 페이지 링크를 AI에게 안내하려는 제안 형식입니다. 모든 AI 서비스가 읽는다고 보장되지는 않습니다. 생성기에 주소와 주요 페이지를 입력하면 복사할 수 있는 파일이 만들어집니다.",
};
export const FAQ_GPTBOT: FaqItem = {
  q: "robots.txt에서 GPTBot을 허용하려면 어떻게 하나요?",
  a: "robots.txt 에 User-agent: GPTBot 줄을 쓰고 그 아래에 Allow: / 를 적습니다. 생성기에서 크롤러를 체크하면 해당 줄이 만들어집니다. 허용할지 말지는 콘텐츠를 학습이나 검색에 쓰이게 할지에 대한 운영 정책에 따라 정하세요.",
};
export const FAQ_PRIVACY: FaqItem = {
  q: "점검한 결과가 서버에 저장되나요?",
  a: "서버에는 저장하지 않습니다. 서버는 입력한 도메인의 robots.txt와 llms.txt, sitemap.xml을 한 번 읽고, 같은 도메인을 GenRank.com에서 조회해 판정과 함께 돌려줍니다. robots.txt가 허용하는 경우에는 AI 봇 이름을 붙인 점검 요청도 몇 번 보냅니다(끌 수 있습니다). 점검 이력(지난번 대비 비교용)은 이 브라우저의 localStorage 에만 저장되며 지우면 사라집니다.",
};
export const FAQ_WHERE: FaqItem = {
  q: "만든 파일은 어디에 올리나요?",
  a: "사이트 최상위 경로에 올려 https://내도메인/robots.txt, https://내도메인/llms.txt 로 열리게 합니다. 올린 뒤 점검 페이지에서 다시 확인해 보세요.",
};
