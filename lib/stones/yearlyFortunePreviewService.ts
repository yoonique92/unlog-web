import "server-only";
import { yearlyReader } from "./yearlyReadingAI";
import type { Situation, Preview } from "../yearly/yearlyReading";

import { findSajuProfileByUserId } from "../server/db/repositories/userRepository";
import { getSaju } from "../saju";
import { getYearlyInterpretation } from "../yearly/yearlyInterpretation";

export type YearlyFortunePreviewResult =
  | { profileReady: false }
  | { profileReady: true; preview: { year: number; text: string; ai?: Preview } };

export async function getYearlyFortunePreviewForUser(
  userId: string,
  year: number,
  situation?: Situation
): Promise<YearlyFortunePreviewResult> {
  const profile = await findSajuProfileByUserId(userId);
  if (!profile) return { profileReady: false };

  if (situation && !profile.birthTimeUnknown) {
    try {
      const ai = await yearlyReader(userId, year, situation, profile).readPreview();
      return { profileReady: true, preview: { year, text: ai.paragraphs.join("\n\n"), ai } };
    } catch {
      console.warn("Yearly preview unavailable, using legacy reading");
    }
  }

  try {
    const saju = getSaju(
      profile.birthDate,
      String(profile.birthHour),
      String(profile.birthMinute),
      profile.calendarType,
      profile.gender,
      profile.birthTimeUnknown
    );
    const yearlyFlow = saju.normalizedSaju.seyun.find(
      (period) => period.year === year
    );
    if (!yearlyFlow) return { profileReady: false };

    const currentDaeun = saju.normalizedSaju.currentDaeun;
    const interpretation = getYearlyInterpretation({
      dayStem: saju.dayStem,
      yearGanzhi: yearlyFlow.ganzhi,
      yearStemTenGod: yearlyFlow.stemTenGod,
      yearBranchTenGod: yearlyFlow.branchTenGod,
      currentDaeunGanzhi: currentDaeun?.ganzhi ?? "",
      currentDaeunStemTenGod: currentDaeun?.stemTenGod ?? "",
      currentDaeunBranchTenGod: currentDaeun?.branchTenGod ?? "",
    });

    return {
      profileReady: true,
      preview: {
        year,
        text: `${interpretation.headline}예요. ${interpretation.summary}`,
      },
    };
  } catch {
    return { profileReady: false };
  }
}
