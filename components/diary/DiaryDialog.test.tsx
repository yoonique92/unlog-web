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
const save = async () => { await act(async () => { fireEvent.click(screen.getByRole("button", { name: "하루 담기" })); }); };
it("requires one mood, supports mood-only saving, opens today's history on reopen, and deletes in place", async () => {
  const storage = vi.spyOn(Storage.prototype, "setItem");
  render(<Harness />);
  expect(screen.getByRole("button", { name: "하루 담기" }).hasAttribute("disabled")).toBe(true);
  expect(screen.getAllByRole("radio")).toHaveLength(8);
  fireEvent.click(screen.getByRole("radio", { name: "행복해" }));
  fireEvent.click(screen.getByRole("radio", { name: "화났어" }));
  expect((screen.getByRole("radio", { name: "행복해" }) as HTMLInputElement).checked).toBe(false);
  await save();
  expect(screen.getByRole("tab", { name: "지난 기록" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText("기분만 기록한 하루야.")).toBeTruthy();
  expect(screen.getByText("이번 달 1개의 소중한 하루를 담았어!")).toBeTruthy();
  expect(screen.getByRole("button", { name: "다음 달" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "기록 팝업 닫기" }));
  fireEvent.click(screen.getByRole("button", { name: "記録を開く" }));
  expect(screen.getByRole("tab", { name: "지난 기록" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "삭제", exact: true }));
  expect(screen.getByText("기분만 기록한 하루야.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
  expect(screen.getByText("이날은 남겨진 기록이 없어.")).toBeTruthy();
  expect(screen.getByText("이번 달 0개의 소중한 하루를 담았어!")).toBeTruthy();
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
  expect(screen.getByText("이번 달 2개의 소중한 하루를 담았어!")).toBeTruthy();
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
