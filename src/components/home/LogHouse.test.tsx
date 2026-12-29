import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ImgHTMLAttributes } from "react";
vi.mock("next/image", () => ({ default: ({ fill, preload, unoptimized, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; preload?: boolean; unoptimized?: boolean }) => {
  void fill; void preload; void unoptimized;
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={props.alt ?? ""} />;
} }));
import LogHouse from "./LogHouse";
beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("offers an outdoor home exit and an accessible record entry point", () => {
  const { container } = render(<LogHouse />);
  expect(screen.getByRole("link", { name: "야외 홈으로 돌아가기" }).getAttribute("href")).toBe("/");
  expect(screen.getByText("오늘의 기록")).toBeTruthy();
  expect(screen.getByRole("button", { name: "오늘의 기록" })).toBeTruthy();
  expect(screen.queryByText("TEST 버전")).toBeNull();
  expect(screen.queryByText("오늘의 운세")).toBeNull();
  expect(container.querySelector("img")?.getAttribute("src")).toBe("/image/home/loghouse-interior-oak.webp");
  expect(container.querySelector("[data-day-pillar]")).toBeNull();
});
