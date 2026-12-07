import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImgHTMLAttributes } from "react";

const mocks = vi.hoisted(() => ({ push: vi.fn(), getSaju: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("../../lib/saju", () => ({ getSaju: mocks.getSaju }));
vi.mock("next/image", () => ({
  default: ({ fill, preload, unoptimized, ...props }: ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean; preload?: boolean; unoptimized?: boolean;
  }) => {
    void fill; void preload; void unoptimized;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt ?? ""} />;
  },
}));
import HomeFortuneDraw from "./HomeFortuneDraw";

describe("outdoor home interactions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.push.mockReset();
    mocks.getSaju.mockReturnValue({ dayStem: "갑", dayBranch: "자" });
    localStorage.clear();
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses the saved profile mapping instead of the former fixed test character", async () => {
    localStorage.setItem("unlog-user", JSON.stringify({
      birthDate: "1992-01-14", birthHour: 13, birthMinute: 0,
      calendarType: "solar", gender: "female",
    }));
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.getByRole("img", { name: "갑자일주 캐릭터" }).getAttribute("src"))
      .toBe("/image/home/gapja-idle.png");
    expect(mocks.getSaju).toHaveBeenCalled();
  });

  it("shows the supplied Sinmi artwork as the unconfigured home default", async () => {
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.getByRole("img", { name: "신미일주 캐릭터" }).getAttribute("src"))
      .toBe("/image/home/shinmi-outdoor.png");
  });

  it("draws once from the crystal ball and opens the existing today route", async () => {
    await act(async () => { render(<HomeFortuneDraw />); });
    const orb = screen.getByRole("button", { name: "오늘의 운세 뽑기" });
    fireEvent.click(orb);
    fireEvent.click(orb);
    expect(orb.hasAttribute("disabled")).toBe(true);
    act(() => vi.advanceTimersByTime(2499));
    expect(screen.queryByRole("button", { name: "자세히 보기" })).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("status").textContent).toContain("오늘의 운세");
    expect(screen.getByRole("img", { name: "신미일주 캐릭터" }).getAttribute("src"))
      .toBe("/image/home/shinmi-outdoor.png");
    fireEvent.click(screen.getByRole("button", { name: "자세히 보기" }));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/today");
  });

  it("releases pending draw timers on unmount", async () => {
    let unmount: () => void;
    await act(async () => { ({ unmount } = render(<HomeFortuneDraw />)); });
    fireEvent.click(screen.getByRole("button", { name: "오늘의 운세 뽑기" }));
    unmount!();
    act(() => vi.advanceTimersByTime(3000));
    expect(mocks.push).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses the facility label and crystal ball for the same draw flow", async () => {
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.getByText("로그하우스").closest("button, a")).toBeNull();
    const label = screen.getByRole("button", { name: "오늘의 운세" });
    fireEvent.click(label);
    expect(label.hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "오늘의 운세 뽑기" }).hasAttribute("disabled"))
      .toBe(true);
    act(() => vi.advanceTimersByTime(2500));
    fireEvent.click(label);
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/today");
  });
  it("shows the authenticated profile name and hides the nameplate for guests", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ user: { id: "member", name: "뀨리" } }),
    } as Response);
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.getByText("뀨리")).toBeTruthy();

    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 401 } as Response);
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(screen.queryByText("뀨리")).toBeNull();
  });

  it("shows and refreshes the browser profile nickname in the static Pages build", async () => {
    vi.stubEnv("NEXT_PUBLIC_UNLOG_PAGES", "true");
    localStorage.setItem("unlog-user", JSON.stringify({ name: "뀨리" }));
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.getByText("뀨리")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();

    localStorage.setItem("unlog-user", JSON.stringify({ name: "새닉네임" }));
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(screen.queryByText("뀨리")).toBeNull();
    expect(screen.getByText("새닉네임")).toBeTruthy();

    localStorage.removeItem("unlog-user");
    await act(async () => { window.dispatchEvent(new StorageEvent("storage", { key: "unlog-user" })); });
    expect(screen.queryByText("새닉네임")).toBeNull();
  });

  it("refreshes edited nicknames and ignores an older profile response", async () => {
    let finishOldRequest!: (response: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise<Response>((resolve) => {
      finishOldRequest = resolve;
    }));
    await act(async () => { render(<HomeFortuneDraw />); });
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ user: { id: "member", name: "새닉네임" } }),
    } as Response);
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(screen.getByText("새닉네임")).toBeTruthy();
    await act(async () => {
      finishOldRequest({
        ok: true,
        json: async () => ({ user: { id: "member", name: "이전닉네임" } }),
      } as Response);
    });
    expect(screen.queryByText("이전닉네임")).toBeNull();
    expect(screen.getByText("새닉네임")).toBeTruthy();
  });

  it("does not use an unauthenticated cached name or an empty profile name", async () => {
    localStorage.setItem("unlog-user", JSON.stringify({ name: "지난방문자" }));
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ user: { id: "member", name: "   " } }),
    } as Response);
    await act(async () => { render(<HomeFortuneDraw />); });
    expect(screen.queryByText("지난방문자")).toBeNull();
    expect(screen.getByLabelText("오늘은 어떤 운이 기다리고 있을까?").textContent)
      .not.toContain("신미");
  });

});
