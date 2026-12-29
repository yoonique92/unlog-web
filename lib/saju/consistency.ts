import { solarToLunar } from "ssaju";
import { getSaju } from ".";
import { getTodayFortuneForUser } from "../today/todayFortuneForUser";
import type { UnlogUser } from "../user/user";

export type BirthInput = Omit<UnlogUser, "name">;

export type ExpectedPillars = { year: string; month: string; day: string; hour: string };

export type ConsistencyPreset = {
  label: string;
  input: BirthInput;
  expected?: ExpectedPillars;
};

export type ConsistencyCheck = {
  label: string;
  status: "pass" | "fail" | "skip";
  detail: string;
};

const REPEAT_COUNT = 100;

// 앞의 두 사례는 외부 만세력 여러 곳과 대조한 정답이 있다. (project/tests/golden/cases.ts)
export const CONSISTENCY_PRESETS: readonly ConsistencyPreset[] = [
  {
    label: "양력 여성 1992-01-14 13:00",
    input: { birthDate: "1992-01-14", birthHour: 13, birthMinute: 0, birthTimeUnknown: false, calendarType: "solar", gender: "female" },
    expected: { year: "辛未", month: "辛丑", day: "己丑", hour: "庚午" },
  },
  {
    label: "양력 남성 1994-03-15 14:30",
    input: { birthDate: "1994-03-15", birthHour: 14, birthMinute: 30, birthTimeUnknown: false, calendarType: "solar", gender: "male" },
    expected: { year: "甲戌", month: "丁卯", day: "庚子", hour: "癸未" },
  },
  {
    label: "음력 월초 자정 1990-03-01 00:10",
    input: { birthDate: "1990-03-01", birthHour: 0, birthMinute: 10, birthTimeUnknown: false, calendarType: "lunar", gender: "female" },
  },
  {
    label: "시간 모름 2002-05-10",
    input: { birthDate: "2002-05-10", birthHour: 12, birthMinute: 0, birthTimeUnknown: true, calendarType: "solar", gender: "female" },
  },
];

// 조회한 날짜에 따라 달라지는 대운·세운은 빼고, 생년월일시로만 정해지는 값을 모은다.
export function readBirthResult(input: BirthInput) {
  const saju = getSaju(
    input.birthDate,
    String(input.birthHour),
    String(input.birthMinute),
    input.calendarType,
    input.gender,
    Boolean(input.birthTimeUnknown),
  );
  return {
    네기둥: saju.pillars,
    오행: saju.fiveElements,
    십성: saju.tenGods,
    십이운성: saju.stages12,
    신살: saju.sals,
    합충: saju.relations,
    신강약: saju.advanced.dayStrength,
  };
}

export type BirthResult = ReturnType<typeof readBirthResult>;

function changedKeys(left: object, right: object) {
  const other = right as Record<string, unknown>;
  return Object.entries(left)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(other[key]))
    .map(([key]) => key);
}

function compare(label: string, left: object, right: object, passDetail: string): ConsistencyCheck {
  const changed = changedKeys(left, right);
  return changed.length === 0
    ? { label, status: "pass", detail: passDetail }
    : { label, status: "fail", detail: `다른 항목: ${changed.join(", ")}` };
}

function checkRepeats(label: string, read: () => object): ConsistencyCheck {
  const first = JSON.stringify(read());
  let different = 0;
  for (let run = 1; run < REPEAT_COUNT; run += 1) {
    if (JSON.stringify(read()) !== first) different += 1;
  }
  return {
    label,
    status: different === 0 ? "pass" : "fail",
    detail: different === 0
      ? `${REPEAT_COUNT}번 모두 같음`
      : `${REPEAT_COUNT}번 중 ${different}번 다름`,
  };
}

function checkCalendars(input: BirthInput, result: BirthResult): ConsistencyCheck {
  const label = "같은 날을 음력으로 입력해도 같은 결과";
  if (input.calendarType === "lunar") {
    return { label, status: "skip", detail: "양력으로 입력했을 때만 비교" };
  }
  const [year, month, day] = input.birthDate.split("-").map(Number);
  const lunar = solarToLunar(year, month, day);
  if (lunar.isLeapMonth) {
    return { label, status: "skip", detail: "윤달은 음력으로 입력할 수 없음" };
  }
  const birthDate = [
    String(lunar.year).padStart(4, "0"),
    String(lunar.month).padStart(2, "0"),
    String(lunar.day).padStart(2, "0"),
  ].join("-");
  return compare(
    label,
    result,
    readBirthResult({ ...input, birthDate, calendarType: "lunar" }),
    `음력 ${birthDate}과 같음`,
  );
}

function checkExpected(result: BirthResult, expected?: ExpectedPillars): ConsistencyCheck {
  const label = "외부 만세력에서 확인한 네 기둥과 비교";
  if (!expected) return { label, status: "skip", detail: "등록된 정답 없음" };
  return compare(label, expected, result.네기둥, "네 기둥 모두 같음");
}

export function checkConsistency(
  input: BirthInput,
  { expected, previous }: { expected?: ExpectedPillars; previous?: BirthResult | null } = {},
) {
  const result = readBirthResult(input);
  const checks: ConsistencyCheck[] = [
    checkRepeats("사주 계산 반복", () => readBirthResult(input)),
    checkRepeats("오늘의 운세 문구와 점수 반복", () => getTodayFortuneForUser(input) ?? {}),
    checkCalendars(input, result),
    checkExpected(result, expected),
    previous
      ? compare("이 브라우저의 지난 결과와 비교", previous, result, "지난번과 같음")
      : { label: "이 브라우저의 지난 결과와 비교", status: "skip", detail: "첫 실행이라 이번 결과를 저장함" },
  ];
  return { result, checks };
}
