// Review-only adapter. Existing rule/copy builders remain unchanged.
// Production APIs must not expose paid content before entitlement validation.
import { buildYearlyCalculationSnapshot } from "./buildYearlyCalculationSnapshot";
import { buildYearlyInterpretationFacts } from "./buildYearlyInterpretationFacts";
import { buildYearlyInterpretationSignals } from "./buildYearlyInterpretationSignals";
import { refineYearlyReviewHeadline } from "./yearlyReviewHeadlines";
import { buildYearlySocialStudyCopies } from "./buildYearlySocialStudyCopies";
import { buildYearlyFreePreviewCopy } from "./buildYearlyFreePreviewCopy";
import { buildYearlyLoveCopy } from "./buildYearlyLoveCopy";
import { buildYearlyCareerCopy } from "./buildYearlyCareerCopy";
import { buildYearlyMoneyCopy } from "./buildYearlyMoneyCopy";
import { buildYearlyConditionCopy } from "./buildYearlyConditionCopy";
import { buildMonthlyCompositeFacts } from "./buildMonthlyCompositeFacts";
import { buildMonthlyCompositeSignals } from "./buildMonthlyCompositeSignals";
import { buildMonthlyFortuneCopies } from "./buildMonthlyFortuneCopy";
import type { YearlyCalculationProfile } from "./types";
import type { LoveSituationKey, CareerSituationKey } from "../yearlyReadingContext";

export type YearlyResultReviewInput = {
  profile: YearlyCalculationProfile;
  targetYear: number;
  love: LoveSituationKey;
  career: CareerSituationKey;
};

export function buildYearlyResultReviewFree(input: YearlyResultReviewInput) {
  const snapshot = buildYearlyCalculationSnapshot({ profile: input.profile, targetYear: input.targetYear });
  const signals = buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({ snapshot }));
  const copy = buildYearlyFreePreviewCopy(snapshot, signals.overall, input.love, input.career, input.profile);
  return { year: input.targetYear, headline: copy.headline, body: copy.body, sourceSignalIds: copy.sourceSignalIds };
}

// Only call for a verified entitlement in production, or after the isolated mock unlock.
// Independent social and study modules reuse the same canonical calculation data.
export function buildYearlyResultReviewPaid(input: YearlyResultReviewInput) {
  const { profile, targetYear, love, career } = input;
  const snapshot = buildYearlyCalculationSnapshot({ profile, targetYear });
  const s = buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({ snapshot }));
  const monthlyFacts = buildMonthlyCompositeFacts(profile, targetYear);
  const monthlySignals = buildMonthlyCompositeSignals(monthlyFacts);
  const monthly = buildMonthlyFortuneCopies(monthlySignals);
  const extra = buildYearlySocialStudyCopies({ profile, snapshot, annualSignals: s.overall, monthlyFacts, monthlySignals, career });
  return {
    year: targetYear,
    sections: [
      { key: "love", label: "애정운", copy: refineYearlyReviewHeadline(buildYearlyLoveCopy({ signals: s.love, love })) },
      { key: "money", label: "금전운", copy: refineYearlyReviewHeadline(buildYearlyMoneyCopy(s.money)) },
      { key: "career", label: "직업운", copy: refineYearlyReviewHeadline(buildYearlyCareerCopy({ signals: s.career, career })) },
      { key: "condition", label: "건강운", copy: refineYearlyReviewHeadline(buildYearlyConditionCopy(s.condition)) },
      { key: "social", label: "대인운", copy: extra.social },
      { key: "study", label: "학업운", copy: extra.study },
    ],
    monthly,
    calendar: monthlyFacts.map(({ calendar }) => ({ displayMonth: calendar.displayMonth, seasonalYear: calendar.seasonalYear, seasonalOrdinal: calendar.seasonalOrdinal })),
  };
}
export type YearlyResultReviewFree = ReturnType<typeof buildYearlyResultReviewFree>;
export type YearlyResultReviewPaid = ReturnType<typeof buildYearlyResultReviewPaid>;
