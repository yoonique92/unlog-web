import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sessionUser = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "사용자",
  provider: "kakao" as const,
};
const ownerUserId = "00000000-0000-4000-8000-000000000001";
const connectionId = "00000000-0000-4000-8000-000000000003";
const friend = {
  name: "친구",
  birthDate: "1994-03-15",
  birthHour: "14",
  birthMinute: "30",
  birthTimeUnknown: false,
  calendarType: "solar" as const,
  gender: "male",
  dayPillar: "庚子",
  characterName: "캐릭터",
  image: "/friend.png",
};

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getFriendsFromPostgres: vi.fn(),
  deleteFriendFromPostgres: vi.fn(),
  getOrCreateInviteFromPostgres: vi.fn(),
  registerFriendFromPostgres: vi.fn(),
  connectFriendUserFromPostgres: vi.fn(),
}));

vi.mock("../../src/lib/server/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("../../src/lib/server/dataSource/postgresFriendService", () => ({
  getFriendsFromPostgres: mocks.getFriendsFromPostgres,
  deleteFriendFromPostgres: mocks.deleteFriendFromPostgres,
  getOrCreateInviteFromPostgres: mocks.getOrCreateInviteFromPostgres,
  registerFriendFromPostgres: mocks.registerFriendFromPostgres,
  connectFriendUserFromPostgres: mocks.connectFriendUserFromPostgres,
}));

import { GET as getFriends, DELETE as deleteFriend } from "../../src/app/api/friends/route";
import { POST as getInvite } from "../../src/app/api/friends/invite/route";
import { POST as registerFriend } from "../../src/app/api/friends/invite/register/route";
import { POST as connectFriend } from "../../src/app/api/friends/connect-user/route";

function registerRequest() {
  return new Request("http://localhost/api/friends/invite/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: "a1b2c3d4", friend }),
  });
}

function connectRequest() {
  return new Request("http://localhost/api/friends/connect-user", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ connectionId }),
  });
}

function deleteRequest() {
  return new Request(
    `http://localhost/api/friends?connectionId=${connectionId}`,
    { method: "DELETE" }
  );
}

function publicFailure(status: number, code?: string, connection?: string) {
  return {
    ok: false as const,
    error: {
      status,
      body: {
        success: false as const,
        error: "공개 오류",
        ...(code ? { code } : {}),
        ...(connection ? { connectionId: connection } : {}),
      },
    },
  };
}

describe("friend routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requires a signed-in user", async () => {
    mocks.getSessionUser.mockResolvedValue(null);

    const responses = await Promise.all([
      getFriends(),
      deleteFriend(deleteRequest()),
      getInvite(),
      connectFriend(connectRequest()),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
    expect(mocks.connectFriendUserFromPostgres).not.toHaveBeenCalled();
  });

  it("friends GET returns the friends of the signed-in user", async () => {
    mocks.getFriendsFromPostgres.mockResolvedValue({
      success: true,
      friends: [{ connectionId, name: "친구" }],
    });

    const response = await getFriends();
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      friends: [{ connectionId }],
    });
    expect(mocks.getFriendsFromPostgres).toHaveBeenCalledWith(sessionUser.id);
  });

  it.each([
    [{ ok: true, response: { success: true } }, 200],
    [publicFailure(404), 404],
    [publicFailure(403), 403],
  ] as const)(
    "friends DELETE returns its service contract",
    async (serviceResult, expectedStatus) => {
      mocks.deleteFriendFromPostgres.mockResolvedValue(serviceResult);

      const response = await deleteFriend(deleteRequest());

      expect(response.status).toBe(expectedStatus);
      expect(mocks.deleteFriendFromPostgres).toHaveBeenCalledWith(
        connectionId,
        sessionUser.id
      );
    }
  );

  it("friends DELETE keeps internal failures on the generic 500 path", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.deleteFriendFromPostgres.mockRejectedValue(new Error("sensitive DB error"));

    const response = await deleteFriend(deleteRequest());
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toMatchObject({ success: false });
    expect(JSON.stringify(body)).not.toContain("sensitive DB error");
  });

  it("invite returns isNew from the service", async () => {
    mocks.getOrCreateInviteFromPostgres.mockResolvedValue({
      success: true,
      code: "deadbeef",
      isNew: false,
    });

    const response = await getInvite();
    await expect(response.json()).resolves.toEqual({
      success: true,
      code: "deadbeef",
      isNew: false,
    });
  });

  it.each([
    [
      {
        ok: true,
        response: { success: true, connectionId, ownerUserId },
      },
      200,
      undefined,
    ],
    [publicFailure(404, "INVALID_INVITE"), 404, "INVALID_INVITE"],
    [
      publicFailure(409, "ALREADY_REGISTERED", connectionId),
      409,
      "ALREADY_REGISTERED",
    ],
    [publicFailure(429, "FRIEND_LIMIT_REACHED"), 429, "FRIEND_LIMIT_REACHED"],
  ] as const)(
    "register preserves success and public error contracts",
    async (serviceResult, expectedStatus, expectedCode) => {
      mocks.registerFriendFromPostgres.mockResolvedValue(serviceResult);

      const response = await registerFriend(registerRequest());
      const body = await response.json();

      expect(response.status).toBe(expectedStatus);
      if (expectedCode) expect(body.code).toBe(expectedCode);
      if (expectedCode === "ALREADY_REGISTERED") {
        expect(body.connectionId).toBe(connectionId);
      }
    }
  );

  it.each([
    [
      {
        ok: true,
        response: {
          success: true,
          alreadyConnected: false,
          connection: { id: connectionId },
        },
      },
      200,
      false,
      undefined,
    ],
    [
      {
        ok: true,
        response: {
          success: true,
          alreadyConnected: true,
          connection: { id: connectionId },
        },
      },
      200,
      true,
      undefined,
    ],
    [publicFailure(409, "ALREADY_CONNECTED"), 409, undefined, "ALREADY_CONNECTED"],
    [publicFailure(400), 400, undefined, undefined],
    [publicFailure(429, "FRIEND_LIMIT_REACHED"), 429, undefined, "FRIEND_LIMIT_REACHED"],
  ] as const)(
    "connect preserves success, idempotency, and public error contracts",
    async (serviceResult, expectedStatus, alreadyConnected, expectedCode) => {
      mocks.connectFriendUserFromPostgres.mockResolvedValue(serviceResult);

      const response = await connectFriend(connectRequest());
      const body = await response.json();

      expect(response.status).toBe(expectedStatus);
      if (alreadyConnected !== undefined) {
        expect(body.alreadyConnected).toBe(alreadyConnected);
      }
      if (expectedCode) expect(body.code).toBe(expectedCode);
    }
  );
});
