import { describe, expect, it } from "vitest";
import { buildYearlyResultReviewFree, buildYearlyResultReviewPaid, type YearlyResultReviewInput } from "./buildYearlyResultReview";
import { LOVE_SITUATIONS, CAREER_SITUATIONS } from "../yearlyReadingContext";
const input: YearlyResultReviewInput = { profile: { birthDate: "2000-01-15", birthHour: 13, birthMinute: 0, birthTimeUnknown: false, calendarType: "solar", gender: "female" }, targetYear: 2027, love: "dating", career: "employed" };
describe("existing yearly result review adapter", () => {
  it("returns an independent free summary without paid fields", () => {
    const result = buildYearlyResultReviewFree(input);
    expect(Object.keys(result).sort()).toEqual(["body","headline","sourceSignalIds","year"]);
    expect(result.headline).not.toBe("");
    expect(result.body.split("\n\n")).toHaveLength(2);
    expect(result.sourceSignalIds.length).toBeGreaterThan(0);
  });
  it("keeps six ordered slots but never invents missing sections", () => {
    const result = buildYearlyResultReviewPaid(input);
    expect(result.sections.map(s => s.label)).toEqual(["연애운","금전운","직업운","건강운","대인운","학업운"]);
    expect(result.sections.filter(s => s.copy).length).toBe(4);
    expect(result.sections.slice(4).every(s => s.copy === null)).toBe(true);
    expect(result.sections.slice(0,4).every(s => (s.copy?.sourceSignalIds.length ?? 0) > 0)).toBe(true);
    expect(result.monthly.map(m => m.displayMonth)).toEqual(Array.from({length:12},(_,i)=>i+1));
    expect(result.calendar[0]).toEqual({displayMonth:1,seasonalYear:2026,seasonalOrdinal:12});
    expect(result.calendar[1]).toEqual({displayMonth:2,seasonalYear:2027,seasonalOrdinal:1});
    expect(result.calendar[11]).toEqual({displayMonth:12,seasonalYear:2027,seasonalOrdinal:11});
  });
  it("uses all seven love and seven career contexts without changing timing", () => {
    const love = LOVE_SITUATIONS.map(({key}) => buildYearlyResultReviewPaid({...input,love:key}));
    const career = CAREER_SITUATIONS.map(({key}) => buildYearlyResultReviewPaid({...input,career:key}));
    expect(new Set(love.map(r=>r.sections[0].copy?.body)).size).toBe(7);
    expect(new Set(career.map(r=>r.sections[2].copy?.body)).size).toBe(7);
    for (const r of [...love,...career]) expect(r.monthly).toEqual(love[0].monthly);
  });
  it("uses target year and accepts an unknown birth time", () => {
    const a = buildYearlyResultReviewPaid(input);
    const b = buildYearlyResultReviewPaid({...input,targetYear:2028});
    const unknown = buildYearlyResultReviewPaid({...input,profile:{...input.profile,birthTimeUnknown:true,birthHour:12}});
    expect(b.year).toBe(2028);
    expect(b.monthly).not.toEqual(a.monthly);
    expect(unknown.monthly).toHaveLength(12);
    expect(unknown.sections.filter(s=>s.copy)).toHaveLength(4);
  });
  it("reports real generated lengths without padding", () => {
    const free=buildYearlyResultReviewFree(input);
    const paid=buildYearlyResultReviewPaid(input);
    console.log("REVIEW LENGTHS",JSON.stringify({free:free.body.length,sections:paid.sections.map(s=>({label:s.label,length:s.copy?.body.length??null})),monthly:paid.monthly.map(m=>m.body.length)}));
  });
});
