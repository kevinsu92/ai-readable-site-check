import type { Doors, Family } from "@/lib/footnotes/doors";
import DoorIcon from "./DoorIcon";

const NAMES: [Family, string][] = [["claude", "Claude"], ["gpt", "GPT"], ["google", "구글"], ["naver", "네이버"]];
const WORD = { shut: "닫힘", open: "열림", unknown: "모름" } as const;
export const DOORS_NOTE = "네 문은 각 회사의 검색용 봇에게 robots.txt가 어떻게 말하는지를 보인 것이에요. 실제로 누가 들어왔는지는 알 수 없어요.";

/** 네 문. 색에 기대지 않도록 모양과 글자를 함께 쓰고, 그 답을 한 AI의 칸은 굵은 테두리로 표시한다. */
export default function FourDoors({ doors, by, big = false }: { doors: Doors; by?: Family | null; big?: boolean }) {
  return (
    <ul className={big ? "doors doors-big" : "doors"} aria-label="검색용 봇 기준 네 문">
      {NAMES.map(([f, name]) => (
        <li key={f} className={`door-cell door-${doors[f]}`} data-by={f === by || undefined}>
          <span>{name}</span><DoorIcon state={doors[f] === "open" ? "open_cited" : doors[f]} /><b>{WORD[doors[f]]}</b>
          {f === by && <span className="sr"> (이 답을 한 AI)</span>}
        </li>
      ))}
    </ul>
  );
}
