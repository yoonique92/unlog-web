import { describe, expect, it } from "vitest";
import { buildYearlyResultReviewFree, buildYearlyResultReviewPaid, type YearlyResultReviewInput } from "./buildYearlyResultReview";
import { LOVE_SITUATIONS, CAREER_SITUATIONS } from "../yearlyReadingContext";
const input: YearlyResultReviewInput = { profile: { birthDate: "2000-01-15", birthHour: 13, birthMinute: 0, birthTimeUnknown: false, calendarType: "solar", gender: "female" }, targetYear: 2027, love: "dating", career: "employed" };
describe("yearly headline presentation", () => {
  it("varies titles across all existing situations", () => {
    const loves = LOVE_SITUATIONS.map(({ key }) => buildYearlyResultReviewPaid({...input, love: key}).sections[0].copy!.headline);
    const careers = CAREER_SITUATIONS.map(({ key }) => buildYearlyResultReviewPaid({...input, career: key}).sections[2].copy!.headline);
    expect(new Set(loves).size).toBe(7); expect(new Set(careers).size).toBe(7);
  });
  it("checks full page titles across years and profiles without changing unavailable sections", () => {
    for (const birthTimeUnknown of [false,true]) for (const targetYear of [2026,2027,2028,2032]) {
      const args={...input,targetYear,profile:{...input.profile,birthTimeUnknown}};
      const free=buildYearlyResultReviewFree(args); const paid=buildYearlyResultReviewPaid(args);
      const titles=[free.headline,...paid.sections.flatMap(s=>s.copy?[s.copy.headline]:[]),...paid.monthly.map(m=>m.headline)];
      expect(titles).toHaveLength(19);
      expect(free.headline.length).toBeGreaterThanOrEqual(25);
      expect(free.headline.length).toBeLessThanOrEqual(40);
      expect(paid.monthly).toHaveLength(12);
      expect(paid.sections.map(s=>s.key)).toEqual(["love","money","career","condition","social","study"]);
      for(const s of paid.sections){expect(s.copy).not.toBeNull();expect(s.copy!.headline.length).toBeGreaterThanOrEqual(20);expect(s.copy!.headline.length).toBeLessThanOrEqual(30);}
      expect(new Set(titles).size).toBe(titles.length);
      expect(titles.filter(t=>/ 해$/.test(t)).length).toBeLessThan(3);
      const endings = new Map<string, number>();
      for (const title of titles) { const ending=title.replace(/[?!.,]+$/,"").split(/\s+/).slice(-2).join(" "); endings.set(ending,(endings.get(ending)??0)+1); }
      expect(Math.max(...endings.values())).toBeLessThanOrEqual(2);
      expect(paid.sections.every(s=>s.copy!==null)).toBe(true);
      console.log("TITLE REVIEW",JSON.stringify({targetYear,birthTimeUnknown,titles}));
    }
  });
});
