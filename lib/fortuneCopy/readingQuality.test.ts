import { describe, expect, it } from "vitest";
import { getTodayFortune } from "../today/todayFortune";
import { calculateTodayCategoryScores } from "../today/todayFortuneCategoryScores";
import { getTodayFortuneDetails } from "../today/todayFortuneDetail";
import type { TenGodName } from "../saju/tenGodUtils";
import { reviewReading } from "./readingQuality";

const TEN_GODS: TenGodName[] = [
  "비견", "겁재", "식신", "상관", "편재",
  "정재", "편관", "정관", "편인", "정인",
];
const ELEMENTS = { 목: 2, 화: 1, 토: 1, 금: 1, 수: 1 };

function codes(text: string) {
  return reviewReading([{ label: "본문", text, contentKind: "yearly_section" }])
    .map(({ code }) => code);
}

describe("어색한 문장 검사", () => {
  it.each([
    ["particle_mismatch", "새로운 기회을 살펴보세요."],
    ["particle_mismatch", "맡은 일를 먼저 끝내보세요."],
    ["particle_mismatch", "스스로 세운 목표으로 움직여보세요."],
    ["double_passive", "노력이 결과로 보여지는 때예요."],
    ["translationese", "관계에 있어서 솔직함이 도움이 돼요."],
    ["repeated_word", "올해는 천천히 천천히 움직여보세요."],
    ["repeated_opening", "올해는 일이 늘어요. 올해는 돈도 살펴요. 올해는 쉬어가도 좋습니다."],
    ["broken_spacing", "일이 늘어요.쉬는 시간도 챙겨보세요."],
  ])("%s 문제를 찾는다", (code, text) => {
    expect(codes(text)).toContain(code);
  });

  it("낱말의 일부를 조사로 오해하지 않는다", () => {
    expect(codes("가을 마을에서 더 나은 길을 찾고, 앞으로 할 일을 정리해보세요.")).toEqual([]);
  });

  it("여러 항목에 같은 문장이 있으면 알린다", () => {
    const text = "지출 계획을 먼저 확인해보세요.";
    expect(reviewReading([
      { label: "재물", text, contentKind: "yearly_section" },
      { label: "직업", text, contentKind: "yearly_section" },
    ])).toEqual([expect.objectContaining({ code: "duplicate_sentence", excerpt: text })]);
  });
});

describe("오늘의 운세 고정 문구", () => {
  it("모든 십성 조합에서 맞춤법과 문장 반복 검사를 통과한다", () => {
    const found = new Set<string>();
    for (const todayStemTenGod of TEN_GODS) {
      for (const todayBranchTenGod of TEN_GODS) {
        for (const strength of ["strong", "neutral", "weak"]) {
          const today = { todayStemTenGod, todayBranchTenGod, strength };
          const fortune = getTodayFortune({
            ...today, dayStem: "甲", fiveElements: ELEMENTS, todayStem: "乙", todayBranch: "丑",
          });
          const scores = calculateTodayCategoryScores({ ...today, fiveElements: ELEMENTS });
          const texts = [
            fortune.headline,
            fortune.tip,
            ...fortune.fortunes.map(({ comment }) => comment),
            ...getTodayFortuneDetails({ ...today, scores }).map(({ comment }) => comment),
          ];
          for (const text of texts) {
            for (const issue of reviewReading([{ label: "오늘", text, contentKind: "today_fortune" }])) {
              found.add(`${issue.code}: ${issue.excerpt ?? ""} | ${text}`);
            }
          }
        }
      }
    }
    expect([...found]).toEqual([]);
  });
});
