export const moods = [
  { label: "행복해", emoji: "🥰" }, { label: "좋았어", emoji: "☺️" },
  { label: "설레", emoji: "🤭" }, { label: "평온해", emoji: "🙂" },
  { label: "슬퍼", emoji: "🥹" }, { label: "지쳤어", emoji: "😮‍💨" },
  { label: "불안해", emoji: "😟" }, { label: "화났어", emoji: "😡" },
] as const;
export type Entry = { mood: number; story: string; sample?: boolean };
export type Entries = Record<string, Entry>;
export const kstDay = (now = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const dayLabel = (day: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date(`${day}T00:00:00+09:00`));
export function shiftMonth(month: string, delta: number) {
  const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
}
export function calendarDays(month: string): (string | null)[] {
  const first = new Date(`${month}-01T00:00:00Z`);
  const last = new Date(`${shiftMonth(month, 1)}-01T00:00:00Z`); last.setUTCDate(0);
  return [...Array<null>(first.getUTCDay()).fill(null), ...Array.from({ length: last.getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}
const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
export const characters = (value: string) => Array.from(segmenter.segment(value), part => part.segment);
export const limitStory = (value: string) => characters(value).slice(0, 300).join("");
export function examples(today: string): Entries {
  return Object.fromEntries([1, 3, 35].map((offset, i) => {
    const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - offset);
    return [d.toISOString().slice(0, 10), { mood: i, story: i === 1 ? "" : "[가상 예시] 작은 여유를 즐긴 하루였어.", sample: true }];
  }));
}

const kstHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", hourCycle: "h23" });
export function kstQuestion(now = new Date()) {
  const hour = Number(kstHour.format(now));
  if (hour >= 6 && hour < 11) return "오늘 아침 기분이 어때?";
  if (hour >= 11 && hour < 17) return "오늘 기분이 어때?";
  return "오늘 하루 어땠어?";
}
