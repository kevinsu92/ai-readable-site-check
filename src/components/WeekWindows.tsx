// 4주 돌려 보기: 막은 글을 단 적 있는 질문과 AI 의 짝을 창 하나로 놓고, 주를 고르면 그 주에 단 곳에 덧문이 내려온다.
// 고르는 칸은 라디오와 CSS 만 써서 스크립트 없이도 움직인다.
import { shortName } from "@/components/FootnoteMarks";
import { monthDay } from "@/lib/date";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import type { SeatRow } from "@/lib/footnotes/again";

const ai = (id: string) => shortName(id).replace("\n", " ");

export default function WeekWindows({ weeks: all, rows: every }: { weeks: string[]; rows: SeatRow[] }) {
  // 칸이 넷이라 최근 네 주만 편다. 그 네 주에 덧문이 한 번도 없던 곳은 뺀다.
  const weeks = all.slice(-4);
  const rows = every.map((r) => ({ ...r, counts: r.counts.slice(-4) })).filter((r) => r.counts.some(Boolean));
  if (!rows.length) return null;
  return (
    <section className="weekwin" data-testid="week-windows">
      <h2>{weeks.length}주 돌려 보기</h2>
      <fieldset>
        <legend className="sr">볼 주 고르기</legend>
        {weeks.map((w, i) => (
          <div key={w} className="ww">
            <label><input type="radio" name="ww" defaultChecked={i === weeks.length - 1} /><span>{monthDay(w)}</span></label>
            <div className="ww-pane">
              <p>{`${monthDay(w)} 주에는 ${rows.length}곳 가운데 ${rows.filter((r) => r.counts[i]).length}곳에 덧문이 내려왔어요. `}<a href={genrankSourcesUrl()} rel="noopener" className="nw">GenRank.com</a></p>
              <div className="ww-grid" aria-hidden="true">{rows.map((r) => <span key={`${r.slug}|${r.modelId}`} className={r.counts[i] ? "shut" : ""} />)}</div>
            </div>
          </div>
        ))}
      </fieldset>
      <details className="src-fold" data-testid="all-seats">
        <summary>{rows.length}곳의 질문과 AI 이름 보기</summary>
        <p className="hint">칸의 수는 그 주에 달린 막은 글 수예요. {weeks.map(monthDay).join(", ")} 순서예요.</p>
        <ul className="ww-list">
          {rows.map((r) => (
            <li key={`${r.slug}|${r.modelId}`}>
              <a href={genrankQuestionUrl(r.slug)} rel="noopener">{r.text}</a>
              <span>{ai(r.modelId)}</span>
              <span className="ww-cells">{r.counts.map((n, i) => <b key={weeks[i]} className={n ? "shut" : ""}><span className="sr">{monthDay(weeks[i])} 주 </span>{n}</b>)}</span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
