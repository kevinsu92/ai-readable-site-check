import weeks from "../../data/derived/door-weeks.json";
import WeekGuess from "./WeekGuess";
import ForecastLine from "./ForecastLine";

/** 다음 주 값 맞히기. 다시 올 안내는 입력창 아래 '질문 맡기기'가 맡는다. */
export default function WeekLine() {
  return (
    <>
      <WeekGuess weeks={weeks.weeks.slice(-3).map((w) => ({ week: w.week, n: w.answersWithShut, answers: w.answers }))} />
      <ForecastLine />
    </>
  );
}
