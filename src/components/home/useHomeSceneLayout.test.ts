import { expect, it } from "vitest";
import { getHomeSceneFrame } from "./useHomeSceneLayout";
it("moves the house scene 20px using existing crop without changing its size", () => {
  const before = getHomeSceneFrame(390, 550);
  const after = getHomeSceneFrame(390, 550, 20);
  expect(after.top).toBe(before.top - 20);
  expect(after.width).toBe(before.width);
  expect(after.height).toBe(before.height);
  expect(after.top + after.height).toBeGreaterThanOrEqual(550);
});
it("limits movement to the remaining bottom crop", () => {
  const before = getHomeSceneFrame(390, 680);
  const after = getHomeSceneFrame(390, 680, 20);
  expect(before.top - after.top).toBeLessThan(20);
  expect(after.top + after.height).toBeCloseTo(680);
});
it("keeps an exactly height-fitted image stationary rather than exposing a gap", () => {
  const after = getHomeSceneFrame(390, 844, 20);
  expect(after.top).toBeCloseTo(0);
  expect(after.height).toBeCloseTo(844);
  expect(after.width / after.height).toBeCloseTo(9 / 16);
});
