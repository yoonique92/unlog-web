import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  getSessionUser: vi.fn(),
  findOrCreateOAuthUserForSession: vi.fn(),
  linkOAuthIdentity: vi.fn(),
}));

vi.mock("../../src/lib/server/auth/session", () => ({
  createSession: mocks.createSession,
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("../../src/lib/server/dataSource/postgresUserService", () => ({
  findOrCreateOAuthUserForSession: mocks.findOrCreateOAuthUserForSession,
  linkOAuthIdentity: mocks.linkOAuthIdentity,
}));

import { GET as callback } from "../../src/app/api/auth/[provider]/callback/route";
import { GET as start, POST as startLink } from "../../src/app/api/auth/[provider]/route";

const cases = [
  { provider: "kakao", host: "kauth.kakao.com", id: "101", profile: { id: 101 } },
  {
    provider: "naver",
    host: "nid.naver.com",
    id: "naver-user",
    profile: { resultcode: "00", response: { id: "naver-user" } },
  },
  { provider: "google", host: "accounts.google.com", id: "google-user", profile: { sub: "google-user" } },
];
const ENV_NAMES = [
  "DATABASE_URL",
  "KAKAO_REST_API_KEY", "KAKAO_CLIENT_SECRET", "KAKAO_REDIRECT_URI",
  "NAVER_CLIENT_ID", "NAVER_CLIENT_SECRET", "NAVER_REDIRECT_URI",
  "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI",
];

const context = (provider: string) => ({ params: Promise.resolve({ provider }) });

function callbackRequest(provider: string, flow: object | null, query = "code=code&state=state") {
  const cookie = flow
    ? `unlog-oauth=${encodeURIComponent(JSON.stringify({ provider, state: "state", ...flow }))}`
    : "";
  return new NextRequest(`http://localhost/api/auth/${provider}/callback?${query}`, {
    headers: { cookie },
  });
}

function mockProvider(profile: object) {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ access_token: "token" }))
    .mockResolvedValueOnce(Response.json(profile));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function location(response: Response) {
  const url = new URL(response.headers.get("location") ?? "");
  return url.pathname + url.search;
}

describe("OAuth routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const name of ENV_NAMES) vi.stubEnv(name, "http://localhost/value");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(cases)("$provider signs in and keeps the invite", async ({ provider, host, id, profile }) => {
    const started = await start(
      new NextRequest(`http://localhost/api/auth/${provider}?connectionId=connection-1`),
      context(provider)
    );
    expect(new URL(started.headers.get("location")!).host).toBe(host);
    const flow = JSON.parse(started.cookies.get("unlog-oauth")!.value);
    expect(new URL(started.headers.get("location")!).searchParams.get("state")).toBe(flow.state);
    expect(flow.connectionId).toBe("connection-1");

    const fetchMock = mockProvider(profile);
    const user = { id: "user-1", name: "", provider };
    mocks.findOrCreateOAuthUserForSession.mockResolvedValue(user);

    const response = await callback(
      callbackRequest(provider, flow, `code=code&state=${flow.state}`),
      context(provider)
    );

    expect(location(response)).toBe("/auth/complete?connectionId=connection-1");
    expect(mocks.findOrCreateOAuthUserForSession).toHaveBeenCalledWith(provider, id);
    expect(mocks.createSession).toHaveBeenCalledWith(user);
    expect(fetchMock.mock.calls.every(([, init]) => init.signal instanceof AbortSignal)).toBe(true);
    expect(response.cookies.get("unlog-oauth")?.value).toBe("");
  });

  it.each([
    ["error=access_denied", { connectionId: "c" }, "/login?error=cancelled&connectionId=c"],
    ["error=server_error", {}, "/login?error=failed"],
    ["code=code&state=other", {}, "/login?error=expired"],
    ["code=code&state=state", null, "/login?error=expired"],
    ["code=code&state=state", { provider: "naver" }, "/login?error=expired"],
    ["error=access_denied", { linkUserId: "user-1" }, "/my?linkError=cancelled"],
  ])("reports %s", async (query, flow, expected) => {
    vi.stubGlobal("fetch", vi.fn());

    const response = await callback(callbackRequest("kakao", flow, query), context("kakao"));

    expect(location(response)).toBe(expected);
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("reports a provider that fails or times out", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError")));

    const response = await callback(callbackRequest("kakao", {}), context("kakao"));

    expect(location(response)).toBe("/login?error=failed");
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it.each(["KAKAO_CLIENT_SECRET", "DATABASE_URL"])("does not start without %s", async (name) => {
    vi.stubEnv(name, "");

    const response = await start(new NextRequest("http://localhost/api/auth/kakao"), context("kakao"));

    expect(location(response)).toBe("/login?error=unavailable");
  });

  it("returns 404 for an unknown provider", async () => {
    const response = await start(new NextRequest("http://localhost/api/auth/apple"), context("apple"));
    expect(response.status).toBe(404);
  });

  it("starts linking only for a signed-in user", async () => {
    const request = new NextRequest("http://localhost/api/auth/naver", { method: "POST" });
    mocks.getSessionUser.mockResolvedValue(null);
    expect((await startLink(request, context("naver"))).status).toBe(401);

    mocks.getSessionUser.mockResolvedValue({ id: "user-1", name: "", provider: "kakao" });
    const response = await startLink(request, context("naver"));

    expect(new URL((await response.json()).url).host).toBe("nid.naver.com");
    expect(JSON.parse(response.cookies.get("unlog-oauth")!.value).linkUserId).toBe("user-1");
  });

  it.each([
    ["linked", "/my?linked=naver"],
    ["taken", "/my?linkError=taken"],
    ["occupied", "/my?linkError=occupied"],
  ])("finishes linking as %s without a new session", async (result, expected) => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", name: "", provider: "kakao" });
    mocks.linkOAuthIdentity.mockResolvedValue(result);
    mockProvider(cases[1].profile);

    const response = await callback(
      callbackRequest("naver", { linkUserId: "user-1" }),
      context("naver")
    );

    expect(location(response)).toBe(expected);
    expect(mocks.linkOAuthIdentity).toHaveBeenCalledWith("user-1", "naver", "naver-user");
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it.each([null, { id: "user-2", name: "", provider: "kakao" }])(
    "does not link when the signed-in user changed",
    async (user) => {
      mocks.getSessionUser.mockResolvedValue(user);
      vi.stubGlobal("fetch", vi.fn());

      const response = await callback(
        callbackRequest("naver", { linkUserId: "user-1" }),
        context("naver")
      );

      expect(location(response)).toBe("/my?linkError=expired");
      expect(mocks.linkOAuthIdentity).not.toHaveBeenCalled();
    }
  );
});
