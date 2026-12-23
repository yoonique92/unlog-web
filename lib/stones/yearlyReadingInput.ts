import "server-only";
import { links } from "./yearlyGrades";
import { createHash } from "node:crypto";
import { getSaju } from "../saju";
import type { findSajuProfileByUserId } from "../db/repositories/userRepository";
import type { Situation } from "../yearlyReading";
import { LOVE_SITUATIONS, CAREER_SITUATIONS } from "../yearlyReadingContext";

type Profile = NonNullable<Awaited<ReturnType<typeof findSajuProfileByUserId>>>;
export function readingSource(profile: Profile, year: number, situation: Situation) {
  const calculate = (target: number) => getSaju(
    profile.birthDate, String(profile.birthHour), String(profile.birthMinute),
    profile.calendarType, profile.gender, profile.birthTimeUnknown, target,
  );
  const saju = calculate(year);
  const n = saju.normalizedSaju;
  const seyun = n.seyun.find(p => p.year === year);
  if (!seyun || profile.birthTimeUnknown) throw Error("Insufficient chart");
  const prior = calculate(year - 1).normalizedSaju;
  const previousSeyun = n.seyun.find(p => p.year === year - 1) ?? prior.seyun.find(p => p.year === year - 1);
  if (!previousSeyun) throw Error("Missing previous year");
  const input = {
    previousSeyun, periodLinks: {
      prior:links(n.pillars,previousSeyun), target:links(n.pillars,seyun),
      decade:n.currentDaeun ? links(n.pillars,n.currentDaeun) : [],
    },
    year, pillars: n.pillars, dayMaster: n.dayMaster, tenGods: n.tenGods,
    hiddenStems: n.hiddenStems, elements: n.elementDistribution,
    strength: saju.advanced.dayStrength.strength, relations: n.relations,
    currentDaeun: n.currentDaeun ?? null, seyun,
    love: LOVE_SITUATIONS.find(p => p.key === situation.love)!.label,
    career: CAREER_SITUATIONS.find(p => p.key === situation.career)!.label,
  };
  const profileKey = createHash("sha256").update(JSON.stringify([
    profile.birthDate, profile.birthHour, profile.birthMinute, profile.birthTimeUnknown,
    profile.calendarType, profile.gender,
  ])).digest("hex");
  function paidPeriods() {
    // ssaju numbers solar-term months from 寅 (February) to 丑 (following January).
    const wolun = Array.from({ length: 12 }, (_, i) => {
      const period = (i ? n : prior).wolun.find(p => p.month === (i || 12));
      if (!period || period.branch !== "丑寅卯辰巳午未申酉戌亥子"[i]) throw Error("Invalid wolun");
      const { stem, branch, ganzhi, stemTenGod, branchTenGod, stage12 } = period;
      return { year, month: i + 1, stem, branch, ganzhi, stemTenGod, branchTenGod, stage12 };
    });
    return { previousSeyun: previousSeyun ?? null, wolun };
  }
  return { input, profileKey, paidPeriods };
}
