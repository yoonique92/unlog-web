import { describe, expect, it } from "vitest";
import { parseFriendSnapshot, parseInviteCode } from "./registerInput";

const friend = {
  name: "친구", birthDate: "1994-03-15", birthHour: "14", birthMinute: "30",
  birthTimeUnknown: false, calendarType: "solar", gender: "male",
  dayPillar: "庚子", characterName: "하얀 쥐",
  image: "/image/friends/mouse_character_men.webp",
};

describe("친구 등록 입력 검사", () => {
  it("올바른 값은 정해진 항목만 남긴다", () => {
    expect(parseFriendSnapshot({ ...friend, ownerUserId: "다른 사람" })).toEqual(friend);
  });

  it.each([
    ["외부 이미지", { image: "https://example.com/a.png" }],
    ["프로토콜 생략 이미지", { image: "//example.com/a.png" }],
    ["상위 경로 이미지", { image: "/image/../secret.png" }],
    ["없는 날짜", { birthDate: "2001-02-30" }],
    ["문자열이 아닌 이름", { name: { toString: "x" } }],
    ["범위를 벗어난 시각", { birthHour: "24" }],
    ["없는 일주", { dayPillar: "<b>" }],
    ["긴 캐릭터 이름", { characterName: "가".repeat(21) }],
    ["없는 성별", { gender: "other" }],
  ])("%s 값은 거절한다", (_label, change) => {
    expect(parseFriendSnapshot({ ...friend, ...change })).toBeNull();
  });

  it("기존 8자리와 새 32자리 초대 코드를 모두 받는다", () => {
    expect(parseInviteCode("a1b2c3d4")).toBe("a1b2c3d4");
    expect(parseInviteCode("a1b2c3d4".repeat(4))).toHaveLength(32);
    expect(parseInviteCode("../x")).toBeNull();
    expect(parseInviteCode({ $ne: null })).toBeNull();
  });
});
