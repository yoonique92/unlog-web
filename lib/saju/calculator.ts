import { calculateSaju, lunarToSolar } from "ssaju";
import type { CalculatedSaju, SajuCalculationInput } from "./types";

const KOREA_TIME_OFFSET_MINUTES = 30;

// 시간을 모르면 저장된 시각과 무관하게 정오로 고정해 일주가 전날로 밀리지 않게 한다.
function parseBirthTime(input: SajuCalculationInput) {
  if (input.birthTimeUnknown) return { hour: 12, minute: 0 };
  if (input.birthTime) {
    const [hour = 12, minute = 0] = input.birthTime.split(":").map(Number);
    return { hour, minute };
  }
  return { hour: input.birthHour ?? 12, minute: input.birthMinute ?? 0 };
}

// 음력 날짜에 양력 달력 연산을 적용하면 월초 자정 출생의 날짜가 틀어지므로 먼저 양력으로 바꾼다.
function resolveSolarDate(input: SajuCalculationInput) {
  const [year, month, day] = input.birthDate.split("-").map(Number);
  return input.calendar === "lunar"
    ? lunarToSolar(year, month, day, false)
    : { year, month, day };
}

export function calculateSajuRaw(input: SajuCalculationInput): CalculatedSaju {
  const { year, month, day } = resolveSolarDate(input);
  const original = parseBirthTime(input);
  const adjustedAt = new Date(
    Date.UTC(year, month - 1, day, original.hour, original.minute - KOREA_TIME_OFFSET_MINUTES),
  );
  const adjusted = {
    year: adjustedAt.getUTCFullYear(),
    month: adjustedAt.getUTCMonth() + 1,
    day: adjustedAt.getUTCDate(),
    hour: adjustedAt.getUTCHours(),
    minute: adjustedAt.getUTCMinutes(),
  };
  const birthTimeUnknown = input.birthTimeUnknown ?? false;
  const raw = calculateSaju({
    ...adjusted,
    gender: input.gender === "female" ? "여" : "남",
    calendar: "solar",
    timezone: input.timezone ?? "Asia/Seoul",
    applyLocalMeanTime: false,
    ...(input.targetYear ? { now: new Date(`${input.targetYear}-07-01T12:00:00+09:00`) } : {}),
  });

  return {
    raw,
    birthTimeUnknown,
    unlogTime: {
      original,
      adjusted,
      policy: birthTimeUnknown
        ? "UNKNOWN_TIME_EXCLUDES_HOUR_PILLAR"
        : "KOREA_MINUS_30_V1",
    },
  };
}
