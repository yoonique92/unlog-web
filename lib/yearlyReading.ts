import type { CareerSituationKey, LoveSituationKey } from "./yearlyReadingContext";

export type Situation = { love: LoveSituationKey; career: CareerSituationKey };
export type Preview = { title: string; hashtags: string[]; paragraphs: string[] };

export const sectionNames = {
  overview: "연간 종합운",
  comparison: "지난해와 달라지는 점",
  health: "건강운",
  money: "재물운",
  career: "직업·학업·사업운",
  love: "연애·결혼운",
  relationships: "인간관계운",
  opportunities: "기회와 주의사항",
} as const;

export type Detail = Record<keyof typeof sectionNames, string | null> & {
  months: (string | null)[];
};
