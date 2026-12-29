import { describe, expect, it } from "vitest";
import { CONSISTENCY_PRESETS, checkConsistency, readBirthResult } from "./consistency";

describe("사주 일관성 확인", () => {
  it.each(CONSISTENCY_PRESETS)("$label 결과가 일관된다", ({ input, expected }) => {
    const { checks } = checkConsistency(input, { expected, previous: readBirthResult(input) });
    expect(checks.filter(({ status }) => status === "fail")).toEqual([]);
  });

  it("지난 결과가 달라지면 어떤 항목인지 알려준다", () => {
    const [first, second] = CONSISTENCY_PRESETS;
    const { checks } = checkConsistency(first.input, { previous: readBirthResult(second.input) });
    expect(checks.at(-1)).toMatchObject({ status: "fail", detail: expect.stringContaining("네기둥") });
  });

  it("정답과 다르면 틀린 기둥을 알려준다", () => {
    const [{ input, expected }] = CONSISTENCY_PRESETS;
    const { checks } = checkConsistency(input, { expected: { ...expected!, day: "甲子" } });
    expect(checks).toContainEqual(expect.objectContaining({ status: "fail", detail: "다른 항목: day" }));
  });
});
