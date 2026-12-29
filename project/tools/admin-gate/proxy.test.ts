// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdminSession, proxy } from "./proxy";

const origin = "https://test.example";
const secret = "s".repeat(32);

function open(path: string, cookie = "", base = origin) {
  return proxy(new NextRequest(base + path, { headers: cookie ? { cookie } : {} }));
}

function mockGoogle(profile: object) {
  const http = vi.fn()
    .mockResolvedValueOnce(Response.json({ access_token: "token" }))
    .mockResolvedValueOnce(Response.json(profile));
  vi.stubGlobal("fetch", http);
}

const callback = () => open("/admin-gate/callback?code=c&state=abc", "__Host-unlog-admin-state=abc");

describe("관리자 전용 잠금", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("ADMIN_GOOGLE_CLIENT_SECRET", "client-secret");
    vi.stubEnv("ADMIN_SESSION_SECRET", secret);
    vi.stubEnv("ADMIN_EMAILS", "First@example.com, second@example.com");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "test.example");
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("설정이 하나라도 없으면 모두 막는다", async () => {
    vi.stubEnv("ADMIN_EMAILS", " , ");
    expect((await open("/")).status).toBe(503);
  });

  it("로그인하지 않으면 화면, API, 이미지를 모두 막는다", async () => {
    for (const path of ["/", "/api/auth/me", "/_next/static/a.js", "/image/a.webp"]) {
      expect((await open(path)).status).toBe(401);
    }
  });

  it("Google 로그인으로 보내고 다른 배포 주소는 대표 주소로 보낸다", async () => {
    const login = await open("/admin-gate/login");
    const target = new URL(login.headers.get("location")!);
    expect(target.host).toBe("accounts.google.com");
    expect(target.searchParams.get("redirect_uri")).toBe(origin + "/admin-gate/callback");
    expect(login.headers.get("set-cookie")).toContain(target.searchParams.get("state"));
    const other = await open("/saju", "", "https://other.example");
    expect(other.headers.get("location")).toBe(origin + "/saju");
  });

  it("승인된 두 계정만 들어간다", async () => {
    for (const email of ["first@example.com", "Second@example.com"]) {
      mockGoogle({ email, email_verified: true });
      const done = await callback();
      expect(done.headers.get("location")).toBe(origin + "/");
      const session = done.cookies.get("__Host-unlog-admin")!.value;
      expect((await open("/", `__Host-unlog-admin=${session}`)).headers.get("x-middleware-next")).toBe("1");
    }
    mockGoogle({ email: "third@example.com", email_verified: true });
    expect((await callback()).status).toBe(403);
    mockGoogle({ email: "first@example.com", email_verified: false });
    expect((await callback()).status).toBe(403);
  });

  it("상태 값이 다르면 로그인을 받지 않는다", async () => {
    expect((await open("/admin-gate/callback?code=c&state=abc", "__Host-unlog-admin-state=xyz")).status).toBe(400);
    expect((await open("/admin-gate/callback?code=c&state=abc")).status).toBe(400);
  });

  it("위조, 만료, 목록에서 빠진 계정의 로그인은 막는다", async () => {
    const valid = createAdminSession("first@example.com", secret);
    const sessions = [
      valid + "x",
      createAdminSession("first@example.com", "x".repeat(32)),
      createAdminSession("first@example.com", secret, Date.now() - 8 * 24 * 60 * 60 * 1000),
      createAdminSession("removed@example.com", secret),
    ];
    for (const session of sessions) {
      expect((await open("/", `__Host-unlog-admin=${session}`)).status).toBe(401);
    }
  });
});
