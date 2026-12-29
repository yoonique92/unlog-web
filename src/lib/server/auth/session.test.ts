import { createHash } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

type StoredSession = {
  userId: string;
  provider: "kakao" | "naver" | "google";
};

const state = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  sessions: new Map<string, StoredSession>(),
  findSession: vi.fn(),
  removeSession: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (state.cookie === undefined ? undefined : { value: state.cookie }),
    set: (_name: string, value: string) => {
      state.cookie = value;
    },
    delete: () => {
      state.cookie = undefined;
    },
  }),
}));

vi.mock("../db/repositories/sessionRepository", () => ({
  insertSession: async (input: StoredSession & { tokenHash: string }) => {
    state.sessions.set(input.tokenHash, input);
  },
  findSession: state.findSession,
  removeSession: state.removeSession,
}));

import { createSession, deleteSession, getSessionUser } from "./session";

const user = { id: "user-1", provider: "kakao" as const };

describe("auth session", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.cookie = undefined;
    state.sessions.clear();
    state.findSession.mockImplementation(async (hash: string) => {
      const session = state.sessions.get(hash);
      return session ? { ...session, displayName: "" } : null;
    });
    state.removeSession.mockImplementation(async (hash: string) => {
      state.sessions.delete(hash);
    });
  });

  it("stores only the hash of the cookie token", async () => {
    await createSession(user);

    const hash = createHash("sha256").update(state.cookie!).digest("hex");
    expect([...state.sessions.keys()]).toEqual([hash]);
    await expect(getSessionUser()).resolves.toEqual({ ...user, name: "" });
  });

  it("rejects the old cookie after logout", async () => {
    await createSession(user);
    const oldCookie = state.cookie;

    await deleteSession();
    expect(state.cookie).toBeUndefined();

    state.cookie = oldCookie;
    await expect(getSessionUser()).resolves.toBeNull();
  });

  it("replaces the previous session when signing in again", async () => {
    await createSession(user);
    const oldCookie = state.cookie;
    await createSession(user);

    expect(state.cookie).not.toBe(oldCookie);
    expect(state.sessions.size).toBe(1);
  });

  it("keeps the cookie when the session row could not be removed", async () => {
    await createSession(user);
    state.removeSession.mockRejectedValueOnce(new Error("db down"));

    await expect(deleteSession()).rejects.toThrow("db down");
    expect(state.cookie).toBeDefined();
  });

  it.each([undefined, "", "old-body.old-signature", "a".repeat(44)])(
    "ignores a malformed cookie without a lookup: %s",
    async (cookie) => {
      state.cookie = cookie;

      await expect(getSessionUser()).resolves.toBeNull();
      expect(state.findSession).not.toHaveBeenCalled();
    }
  );
});
