import { describe, expect, it } from "vitest";

import {
  getStoredFriendCountForUser,
} from "./limit";

function createConnections(ownerCount: number) {
  return Array.from({ length: ownerCount }, () => ({
    ownerUserId: "owner-1",
    friendUserId: null,
  }));
}

describe("stored friend limit", () => {
  it("저장한 친구 수를 센다", () => {
    const connections = createConnections(49);

    expect(getStoredFriendCountForUser(connections, "owner-1")).toBe(49);
  });

  it("다른 사용자의 관계와 화면용 mock/sample은 계산하지 않는다", () => {
    const connections = [
      ...createConnections(49),
      { ownerUserId: "owner-2", friendUserId: null },
    ];

    expect(getStoredFriendCountForUser(connections, "owner-1")).toBe(49);
  });

  it("가입으로 연결된 양쪽 사용자의 실제 관계를 계산한다", () => {
    const connections = [
      { ownerUserId: "owner-1", friendUserId: "member-1" },
    ];

    expect(getStoredFriendCountForUser(connections, "owner-1")).toBe(1);
    expect(getStoredFriendCountForUser(connections, "member-1")).toBe(1);
  });
});
