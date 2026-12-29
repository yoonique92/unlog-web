import { getSaju } from "../saju";

const seoulDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function calculateDaySaju(date: string) {
  // 오늘의 일주를 얻기 위해 정오 12시 기준으로 계산한다.
  const { day } = getSaju(date, "12", "0", "solar", "female").pillarDetails;

  return {
    date,
    stem: day.stem,
    branch: day.branch,
    stemKo: day.stemKo,
    branchKo: day.branchKo,
    ganzhi: `${day.stem}${day.branch}`,
  };
}

let lastDaySaju: ReturnType<typeof calculateDaySaju> | null = null;

// 하루 동안 값이 같으므로 날짜가 바뀔 때만 다시 계산한다.
export function getTodaySaju(customDate?: string) {
  const targetDate = customDate ? new Date(`${customDate}T12:00:00+09:00`) : new Date();
  const date = seoulDateFormatter.format(targetDate);

  if (lastDaySaju?.date !== date) lastDaySaju = calculateDaySaju(date);
  return lastDaySaju;
}
