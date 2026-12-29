import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SocialLoginCompletePage from "./page";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => navigation.searchParams,
}));

const baseProfile = {
  birthDate: "1990-01-02",
  birthHour: 10,
  birthMinute: 30,
  calendarType: "solar",
  gender: "male",
};

function mockAuthMeUser(options: {
  sajuProfile?: Record<string, unknown> | null;
  omitSajuProfile?: boolean;
}) {
  const user: Record<string, unknown> = {
    id: "user-id",
    name: "기존이름",
    provider: "kakao",
  };

  if (!options.omitSajuProfile) {
    user.sajuProfile = options.sajuProfile;
  }

  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, user }),
    })
  );
}

describe("SocialLoginCompletePage", () => {
  beforeEach(() => {
    localStorage.clear();
    navigation.replace.mockReset();
    navigation.searchParams = new URLSearchParams();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ["JSON OFF", baseProfile],
    ["PostgreSQL ON", { ...baseProfile, birthTimeUnknown: false }],
  ])(
    "%s 응답에서 name 없는 sajuProfile 객체를 기존 사용자로 처리한다",
    async (_source, sajuProfile) => {
      mockAuthMeUser({ sajuProfile });

      render(<SocialLoginCompletePage />);

      await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/"));
      expect(navigation.replace).not.toHaveBeenCalledWith("/onboarding/saju");
      expect(JSON.parse(localStorage.getItem("unlog-user") ?? "null")).toMatchObject({
        name: "기존이름",
        birthDate: baseProfile.birthDate,
      });
    }
  );

  it("name이 있는 sajuProfile도 기존 사용자로 처리한다", async () => {
    mockAuthMeUser({ sajuProfile: { ...baseProfile, name: "프로필이름" } });

    render(<SocialLoginCompletePage />);

    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/"));
    expect(navigation.replace).not.toHaveBeenCalledWith("/onboarding/saju");
  });

  it("sajuProfile이 null이면 onboarding으로 이동한다", async () => {
    mockAuthMeUser({ sajuProfile: null });

    render(<SocialLoginCompletePage />);

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/onboarding/saju")
    );
    expect(localStorage.getItem("unlog-user")).toBeNull();
  });

  it("sajuProfile 필드가 없으면 onboarding으로 이동한다", async () => {
    mockAuthMeUser({ omitSajuProfile: true });

    render(<SocialLoginCompletePage />);

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/onboarding/saju")
    );
    expect(localStorage.getItem("unlog-user")).toBeNull();
  });

  it("다른 회원으로 로그인하면 앞사람의 사주 정보를 지운다", async () => {
    localStorage.setItem("unlog-user-id", "previous-user");
    localStorage.setItem("unlog-user", JSON.stringify(baseProfile));
    mockAuthMeUser({ sajuProfile: null });

    render(<SocialLoginCompletePage />);

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/onboarding/saju")
    );
    expect(localStorage.getItem("unlog-user")).toBeNull();
    expect(localStorage.getItem("unlog-user-id")).toBe("user-id");
  });

  it("친구 연결에 실패해도 계속할 수 있다", async () => {
    navigation.searchParams = new URLSearchParams("connectionId=connection-1");
    mockAuthMeUser({ sajuProfile: baseProfile });
    vi.mocked(fetch).mockImplementationOnce(vi.mocked(fetch).getMockImplementation()!);
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);

    render(<SocialLoginCompletePage />);

    fireEvent.click(await screen.findByRole("button", { name: "연결 없이 계속하기" }));
    expect(navigation.replace).toHaveBeenCalledWith("/");
  });

  it("로그인을 확인하지 못하면 다시 로그인할 수 있다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    render(<SocialLoginCompletePage />);

    fireEvent.click(await screen.findByRole("button", { name: "다시 로그인하기" }));
    expect(navigation.replace).toHaveBeenCalledWith("/login?error=failed");
  });
});
