import { getSaju } from "../saju";
import { getTenGodForBranch, getTenGodForStem } from "../saju/tenGodUtils";
import { getTodaySaju } from "./today";
import { getTodayFortune } from "./todayFortune";
import { calculateTodayCategoryScores } from "./todayFortuneCategoryScores";
import { getTodayFortuneDetails } from "./todayFortuneDetail";
import { getScoreAdjustedHeadline } from "./todayFortuneHeadline";
import { personalizeTodayFortune } from "./todayFortunePersonalizer";
import { calculateTodayFortuneScore } from "./todayFortuneScore";
import type { UnlogUser } from "../user/user";

export const GUEST_TODAY_HEADLINE = "미뤄둔 일을 가볍게 시작해보기 좋은 날이에요.";

// 홈 팝업과 상세 페이지가 같은 계산 결과를 쓰도록 한곳에서 만든다.
// 사주 정보가 부족하면 null을 돌려주고, 화면이 비회원 문구를 고른다.
export function getTodayFortuneForUser(user: Partial<UnlogUser>) {
  if (
    !user.birthDate ||
    user.birthHour === undefined ||
    user.birthMinute === undefined ||
    !user.calendarType ||
    !user.gender
  ) {
    return null;
  }

  const saju = getSaju(
    user.birthDate,
    String(user.birthHour),
    String(user.birthMinute),
    user.calendarType,
    user.gender,
    Boolean(user.birthTimeUnknown),
  );
  const today = getTodaySaju();
  const todayStemTenGod = getTenGodForStem(saju.dayStem, today.stem);
  const todayBranchTenGod = getTenGodForBranch(saju.dayStem, today.branch);
  const { fiveElements, tenGods } = saju;
  const { strength } = saju.advanced.dayStrength;

  const fortune = personalizeTodayFortune({
    fortune: getTodayFortune({
      dayStem: saju.dayStem,
      fiveElements,
      strength,
      todayStem: today.stem,
      todayBranch: today.branch,
      todayStemTenGod,
      todayBranchTenGod,
    }),
    tenGods,
    fiveElements,
    strength,
  });
  const scores = calculateTodayCategoryScores({
    todayStemTenGod,
    todayBranchTenGod,
    fiveElements,
    strength,
  });
  const score = calculateTodayFortuneScore({ scores });

  return {
    fortune: {
      ...fortune,
      headline: getScoreAdjustedHeadline(fortune.headline, score),
    },
    score,
    scores,
    details: getTodayFortuneDetails({
      todayStemTenGod,
      todayBranchTenGod,
      strength,
      scores,
    }),
  };
}
