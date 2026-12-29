import { describe, expect, it } from "vitest";
import { getSaju } from "../saju";
import { calculateSajuWithBoundaryPolicies } from "./policyAdapter";

function relationsOf(saju: ReturnType<typeof getSaju>) {
  return Object.values(saju.normalizedSaju.relations).flat();
}

describe("음력 자정 직후 출생", () => {
  // 같은 날의 음력·양력 표기를 짝지어 같은 원국이 나오는지 확인한다.
  it.each([
    ["1990-01-01", "1990-01-27"],
    ["1990-03-01", "1990-03-27"],
    ["1990-05-01", "1990-05-24"],
  ])("음력 %s 00:10은 양력 %s 00:10과 같은 원국이다", (lunarDate, solarDate) => {
    const lunar = getSaju(lunarDate, "0", "10", "lunar", "male", false, 2026);
    const solar = getSaju(solarDate, "0", "10", "solar", "male", false, 2026);

    expect(lunar.pillars).toEqual(solar.pillars);
    expect(lunar.calculationPolicy).toEqual(solar.calculationPolicy);
    expect(lunar.calculationPolicy.effectiveDayDate).toBe(solarDate);
  });
});

describe("태어난 시간을 모르는 경우", () => {
  it("오행 분포와 관계에 임의의 시주를 섞지 않는다", () => {
    const saju = getSaju("1990-05-10", "12", "0", "solar", "male", true, 2026);

    // 庚午·辛巳·乙亥 여섯 글자만 집계한다.
    expect(saju.fiveElements).toEqual({ 목: 1, 화: 2, 토: 0, 금: 2, 수: 1 });
    expect(relationsOf(saju).flatMap(({ pillars }) => pillars)).not.toContain("hour");
  });

  it("저장된 시각이 무엇이든 같은 원국을 유지한다", () => {
    const pillars = ["0", "12", "23"].map(
      (hour) => getSaju("1988-07-01", hour, "10", "solar", "male", true, 2026).pillars,
    );

    expect(pillars[0]).toEqual(pillars[1]);
    expect(pillars[2]).toEqual(pillars[1]);
  });
});

describe("합·충·형·파·해 형식", () => {
  it("일반 시각 출생도 관계마다 참여 기둥과 글자를 모두 담고 중복하지 않는다", () => {
    const { normalized } = calculateSajuWithBoundaryPolicies({
      birthDate: "1990-05-10",
      birthTime: "12:00",
      gender: "male",
      targetYear: 2026,
    });

    expect(normalized.relations.clashes).toEqual([
      expect.objectContaining({ source: "stem", pillars: ["month", "day"], symbols: ["辛", "乙"] }),
      expect.objectContaining({ source: "branch", pillars: ["month", "day"], symbols: ["巳", "亥"] }),
    ]);
  });
});
