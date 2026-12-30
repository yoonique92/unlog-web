import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ImgHTMLAttributes } from "react";
import { saveRelationshipTarget } from "../../lib/friends/relationshipTarget";
import { saveUser } from "../../lib/user/savedUser";
import FriendRelationshipDetail from "./FriendRelationshipDetail";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("next/image", () => ({ default: (props: ImgHTMLAttributes<HTMLImageElement>) => {
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={props.alt ?? ""} />;
} }));

const partner = { name: "하늘", dayPillar: "병신", image: "/image/friends/tiger_character_women.webp" };

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(cleanup);

it("내 정보가 없으면 점수 대신 입력 안내를 보여준다", async () => {
  saveRelationshipTarget(partner);
  render(<FriendRelationshipDetail />);

  expect(await screen.findByRole("link", { name: "내 정보 입력하기" })).toBeTruthy();
  expect(screen.queryByText("점")).toBeNull();
});

it("상대가 없으면 궁합보기로 안내한다", async () => {
  render(<FriendRelationshipDetail />);

  const link = await screen.findByRole("link", { name: "상대 추가하러 가기" });
  expect(link.getAttribute("href")).toBe("/compatibility");
});

it("두 사람의 정보가 있으면 점수를 보여준다", async () => {
  saveRelationshipTarget(partner);
  saveUser({
    name: "민지", birthDate: "1994-03-15", birthHour: 14, birthMinute: 30,
    calendarType: "solar", gender: "female",
  });
  render(<FriendRelationshipDetail />);

  expect(await screen.findByText("점")).toBeTruthy();
  expect(screen.getByText("하늘님")).toBeTruthy();
});
