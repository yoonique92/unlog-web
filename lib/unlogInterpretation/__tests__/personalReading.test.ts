import { describe, expect, it } from "vitest";
import { fixture, original } from "./phase1bFixtures";
import { buildEvidenceBundle } from "../evidenceAdapter";
import { interpretEvidence } from "../interpretationEngine";
import { planNarrative } from "../narrativePlanner";
import { generateYearlyCopy } from "../copyGenerator";
import type { YearlyCalculationProfile } from "../../yearly/types";
import type { NarrativeContext } from "../narrativePlanTypes";

function read(id: string, year: number, context: NarrativeContext = {}) {
  const profile = fixture.profiles.find(f => f.id === id)!.profile as YearlyCalculationProfile;
  const bundle = buildEvidenceBundle(original(profile, year));
  const result = interpretEvidence(bundle, { p1s: true, p1f: true, p2: true });
  const plan = planNarrative(result, bundle, context, { annualRolePreview: true });
  const copy = generateYearlyCopy(plan);
  expect(copy).toEqual(generateYearlyCopy(structuredClone(plan)));
  expect(copy.status).toBe("generated");
  expect(copy.unexpressedMeaningIds).toEqual([]);
  expect(copy.body).not.toMatch(/운에 새로 나타나요|감당 범위|요구를 뒷받침할 수 있고|성과·배분/);
  return { copy, plan };
}

describe("Personal yearly readings", () => {
  it("retains the three distinct responsibility and response scopes", () => {
    const a = read("A", 2027).copy.body!;
    const c = read("C", 2027).copy.body!;
    const e = read("E", 2027).copy.body!;
    expect(a).toContain("책임");
    expect(a).not.toMatch(/공동|각자 쓸 몫/);
    expect(c).toContain("각자 쓸 몫");
    expect(c).not.toMatch(/승진|직책|책임이 늘/);
    expect(e).toContain("요청의 기준");
    expect(e).toContain("제약");
    expect(e).not.toMatch(/각자 쓸 몫|부담이 줄/);
  });
  it("grounds an example only in a permitted context", () => {
    const student = read("E", 2027, {career:"student"});
    const work = read("E", 2027, {career:"employed",love:"married"});
    expect(student.plan.meanings).toEqual(work.plan.meanings);
    expect(student.copy.body).toContain("발표 자료");
    expect(student.copy.body).not.toContain("생활비");
    expect(work.copy.body).toContain("기획안");
    expect(work.copy.body).toContain("생활비");
  });
  it("keeps personal activity and allocation independent when required", () => {
    expect(read("F01",2027).copy.body).toContain("직접 진행하는 일");
    const separate = read("F04",2030);
    expect(separate.plan.groups).toHaveLength(3);
    expect(separate.copy.paragraphs[1]).toContain("새로 쓰는 경우");
  });
});
