import { getFootnotes } from "@/lib/footnotes/data";
import { homeCase } from "@/lib/footnotes/ledger";

/** 홈 첫 화면의 문. 입력창이 바로 아래에 오므로 낮게 만든다. */
export default function DoorHero() {
  const c = homeCase(getFootnotes());
  return (
    <div className="door">
      <div className="door-in">
        <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
        {c && <p className="door-say">&ldquo;<em>들어오지 마세요</em>&rdquo;라고 적힌 글이<br />AI의 각주에 있었어요</p>}
      </div>
      <span className="knob" aria-hidden="true" />
    </div>
  );
}
