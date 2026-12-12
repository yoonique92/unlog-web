import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useRef, useState } from "react";
import DiaryDialog from "./DiaryDialog";
import { type Entries, type Entry } from "./model";
function Harness({ fail = false }: { fail?: boolean }) {
  const [entries, setEntries] = useState<Entries>({});
  const [open, setOpen] = useState(true);
  const opener = useRef<HTMLButtonElement>(null);
  return <><button ref={opener} onClick={() => setOpen(true)}>記録を開く</button>{open && <DiaryDialog entries={entries} opener={opener} onClose={() => setOpen(false)}
    onSave={(date: string, entry: Entry) => { if (fail) throw new Error("テスト保存エラー"); setEntries(current => ({ ...current, [date]: entry })); }}
    onDelete={date => setEntries(current => { const next = { ...current }; delete next[date]; return next; })}
    onExamples={examples => setEntries(current => ({ ...examples, ...current }))} />}</>;
}
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-09T03:00:00Z"));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function(this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const save = async () => { await act(async () => { fireEvent.click(screen.getByRole("button", { name: /기록하기|수정 저장/ })); }); };
it("requires one mood, supports mood-only saving, opens today's history on reopen, and deletes in place", async () => {
  const storage = vi.spyOn(Storage.prototype, "setItem");
  render(<Harness />);
  expect(screen.getByRole("button", { name: /기록하기|수정 저장/ }).hasAttribute("disabled")).toBe(true);
  expect(screen.getAllByRole("radio")).toHaveLength(8);
  fireEvent.click(screen.getByRole("radio", { name: "행복해" }));
  fireEvent.click(screen.getByRole("radio", { name: "화났어" }));
  expect((screen.getByRole("radio", { name: "행복해" }) as HTMLInputElement).checked).toBe(false);
  await save();
  expect(screen.getByRole("tab", { name: "지난 기록" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText("감정만 기록해둔 상태야")).toBeTruthy();
  expect(screen.getByText("이번 달 1개의 소중한 하루를 기록했어!")).toBeTruthy();
  expect(screen.getByRole("button", { name: "다음 달" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "기록 팝업 닫기" }));
  fireEvent.click(screen.getByRole("button", { name: "記録を開く" }));
  expect(screen.getByRole("tab", { name: "지난 기록" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "삭제", exact: true }));
  expect(screen.getByText("감정만 기록해둔 상태야")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
  expect(screen.getByText("아직 기록되지 않은 하루야")).toBeTruthy();
  expect(screen.getByText("이번 달 0개의 소중한 하루를 기록했어!")).toBeTruthy();
  expect(storage).not.toHaveBeenCalled();
});
it("edits a prior date without changing its date or duplicating entries", async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("tab", { name: "지난 기록" }));
  fireEvent.click(screen.getByRole("button", { name: "가상 예시 불러오기" }));
  fireEvent.click(screen.getByRole("button", { name: /2026년 12월 8일.*기록 있음/ }));
  fireEvent.click(screen.getByRole("button", { name: "수정", exact: true }));
  fireEvent.change(screen.getByRole("textbox", { name: /오늘의 이야기/ }), { target: { value: "한글 테스트\n둘째 줄" } });
  fireEvent.click(screen.getByRole("radio", { name: "평온해" }));
  await save();
  const detail = within(screen.getByRole("region", { name: "선택한 날짜의 기록" }));
  expect(detail.getByText("2026년 12월 8일 화요일")).toBeTruthy();
  expect(detail.getByText(/한글 테스트/)).toBeTruthy();
  expect(screen.getByText("이번 달 2개의 소중한 하루를 기록했어!")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "이전 달" }));
  expect(screen.getByText("2026년 11월")).toBeTruthy();
});
it("keeps the draft after failure and respects the 300-character limit including composition", async () => {
  render(<Harness fail />);
  const input = screen.getByRole("textbox", { name: /오늘의 이야기/ }) as HTMLTextAreaElement;
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: "가".repeat(301) } });
  fireEvent.compositionEnd(input);
  expect(input.value.length).toBe(300);
  fireEvent.click(screen.getByRole("radio", { name: "좋았어" }));
  await save();
  expect(screen.getByRole("alert").textContent).toBe("テスト保存エラー");
  expect(input.value.length).toBe(300);
});

it("updates the KST question at a time boundary while open, including midnight", () => {
  vi.setSystemTime(new Date("2026-12-08T20:59:59Z"));
  render(<Harness />);
  expect(screen.getByText("오늘 하루 어땠어?")).toBeTruthy();
  expect(screen.queryByText("오늘의 기분을 선택해 봐.")).toBeNull();
  expect(screen.queryByText("옆으로 밀어서 기분을 골라 봐.")).toBeNull();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByText("오늘 아침 기분이 어때?")).toBeTruthy();
  vi.setSystemTime(new Date("2026-12-09T14:59:59Z"));
  fireEvent.focus(window);
  expect(screen.getByText("오늘 하루 어땠어?")).toBeTruthy();
  act(() => vi.advanceTimersByTime(60000));
  expect(screen.getByText("2026년 12월 10일 목요일")).toBeTruthy();
});

it("treats whitespace-only stories as mood-only and resets scroll only on tab/editor transitions", async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("radio", { name: "평온해" }));
  fireEvent.change(screen.getByRole("textbox", { name: /오늘의 이야기/ }), { target: { value: "  \n  " } });
  await save();
  const detail = within(screen.getByRole("region", { name: "선택한 날짜의 기록" }));
  expect(detail.getByText("감정만 기록해둔 상태야")).toBeTruthy();
  expect(detail.queryByText("이날의 기분")).toBeNull();
  expect(detail.getByText("🙂 평온해")).toBeTruthy();
  const panel = screen.getByRole("tabpanel");
  panel.scrollTop = 120;
  fireEvent.click(screen.getByRole("button", { name: /2026년 12월 8일.*기록 없음/ }));
  expect(panel.scrollTop).toBe(120);
  expect(screen.getByText("아직 기록되지 않은 하루야")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "오늘의 기록" }));
  expect(panel.scrollTop).toBe(0);
  panel.scrollTop = 120;
  fireEvent.click(screen.getByRole("tab", { name: "지난 기록" }));
  expect(panel.scrollTop).toBe(0);
});

it("keeps the exact placeholder and reduces the previous panel height to two thirds in both tabs", () => {
  vi.stubGlobal("innerHeight", 1000);
  // jsdom does not perform layout. The component now measures the header's
  // computed CSS height (then adds 4.75px and rounds), not its offsetHeight.
  const realGetComputedStyle = window.getComputedStyle.bind(window);
  vi.stubGlobal("getComputedStyle", (element: Element, pseudo?: string | null) => {
    const style = realGetComputedStyle(element, pseudo);
    if (element.tagName === "HEADER") {
      Object.defineProperty(style, "height", { configurable: true, value: "145px" });
    }
    return style;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function(this: HTMLElement) {
    return this.dataset.assetSlot ? 56 : 0;
  });
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(600);
  render(<Harness />);
  expect(screen.getByPlaceholderText("오늘은 어떤 하루였어? 특별하지 않은 하루도 좋아. 너만의 이야기를 남겨 봐!")).toBeTruthy();
  const dialog = screen.getByRole("dialog");
  expect(parseFloat(dialog.style.getPropertyValue("--log-height"))).toBeCloseTo((709.8 - 56 / .9 * .5) * 2 / 3 + 28);
  expect(parseFloat(dialog.style.getPropertyValue("--log-panel-height"))).toBeCloseTo((709.8 - 56 / .9 * .5) * 2 / 3);
  fireEvent.click(screen.getByRole("tab", { name: "지난 기록" }));
  expect(parseFloat(dialog.style.getPropertyValue("--log-height"))).toBeCloseTo((709.8 - 56 / .9 * .5) * 2 / 3 + 28);
  vi.stubGlobal("innerHeight", 500);
  fireEvent(window, new Event("resize"));
  expect(parseFloat(dialog.style.getPropertyValue("--log-height"))).toBeCloseTo(((500 - 24) * .91 - 56 / .9 * .5) * 2 / 3 + 28);
  vi.stubGlobal("innerHeight", 300);
  fireEvent(window, new Event("resize"));
  expect(parseFloat(dialog.style.getPropertyValue("--log-panel-height"))).toBe(198);
});
