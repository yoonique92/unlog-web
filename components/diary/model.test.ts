import { expect, it } from "vitest";
import { calendarDays, characters, kstDay, limitStory, moods, shiftMonth } from "./model";
it("uses KST at midnight boundaries", () => {
  expect(kstDay(new Date("2026-12-08T14:59:59Z"))).toBe("2026-12-08");
  expect(kstDay(new Date("2026-12-08T15:00:00Z"))).toBe("2026-12-09");
});
it("builds leap-year calendars and changes years", () => {
  const days = calendarDays("2024-02");
  expect(days.filter(Boolean)).toHaveLength(29);
  expect(days.indexOf("2024-02-01")).toBe(4);
  expect(calendarDays("2025-02").filter(Boolean)).toHaveLength(28);
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  expect(shiftMonth("2026-12", 1)).toBe("2027-01");
});
it("limits 300 visible characters without splitting Hangul or joined emoji", () => {
  const text = "가".repeat(299) + "👨‍👩‍👧‍👦" + "더";
  expect(characters(limitStory(text))).toHaveLength(300);
  expect(limitStory(text).endsWith("👨‍👩‍👧‍👦")).toBe(true);
  expect(moods.map(m => m.label)).toEqual(["행복해", "좋았어", "설레", "평온해", "슬퍼", "지쳤어", "불안해", "화났어"]);
});
