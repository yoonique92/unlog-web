import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getAuthMeUserFromPostgres: vi.fn(),
  saveUserSajuProfileToPostgres: vi.fn(),
}));

vi.mock("../../src/lib/server/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("../../src/lib/server/dataSource/postgresUserService", () => ({
  getAuthMeUserFromPostgres: mocks.getAuthMeUserFromPostgres,
  saveUserSajuProfileToPostgres: mocks.saveUserSajuProfileToPostgres,
}));

import { GET as getAuthMe } from "../../src/app/api/auth/me/route";
import { POST as saveSaju } from "../../src/app/api/users/saju/route";

const sessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "사용자",
  provider: "kakao" as const,
};
const profile = {
  name: "새 이름",
  birthDate: "1994-03-15",
  birthHour: 14,
  birthMinute: 30,
  birthTimeUnknown: false,
  calendarType: "solar" as const,
  gender: "male" as const,
};

function createSajuRequest(body: object) {
  return new Request("http://localhost/api/users/saju", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("user routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser);
  });

  it("auth/me returns the PostgreSQL contract", async () => {
    const body = {
      success: true,
      user: { ...sessionUser, sajuProfile: profile },
    };
    mocks.getAuthMeUserFromPostgres.mockResolvedValue({
      found: true,
      response: body,
    });

    const response = await getAuthMe();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(body);
    expect(mocks.getAuthMeUserFromPostgres).toHaveBeenCalledWith(
      sessionUser.id,
      sessionUser.provider
    );
  });

  it("auth/me maps a missing DB user to the existing 401 contract", async () => {
    mocks.getAuthMeUserFromPostgres.mockResolvedValue({
      found: false,
      reason: "USER_NOT_FOUND",
    });

    const response = await getAuthMe();

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ success: false });
  });

  it("users/saju rejects invalid input", async () => {

    const response = await saveSaju(createSajuRequest({ ...profile, name: "" }));

    expect(response.status).toBe(400);
    expect(mocks.saveUserSajuProfileToPostgres).not.toHaveBeenCalled();
  });

  it("users/saju preserves unknown-time normalization", async () => {
    const normalizedProfile = {
      ...profile,
      birthHour: 12,
      birthMinute: 0,
      birthTimeUnknown: true,
    };
    mocks.saveUserSajuProfileToPostgres.mockResolvedValue({
      ok: true,
      response: { success: true, sajuProfile: normalizedProfile },
    });

    const response = await saveSaju(
      createSajuRequest({
        ...profile,
        birthHour: 1,
        birthMinute: 2,
        birthTimeUnknown: true,
      })
    );

    expect(mocks.saveUserSajuProfileToPostgres).toHaveBeenCalledWith({
      userId: sessionUser.id,
      ...normalizedProfile,
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      sajuProfile: normalizedProfile,
    });
  });
});
