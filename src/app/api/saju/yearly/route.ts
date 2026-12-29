import { parseYearlyReadingContext } from "../../../../lib/yearly/yearlyReadingContext";
import { NextResponse } from "next/server";

import { getSessionUser } from "../../../../lib/server/auth/session";
import { getYearlyFortuneForUser } from "../../../../lib/stones/yearlyFortuneReadService";
import { errorResponse, loginRequiredResponse } from "../../../../lib/server/api/responses";

function parseYear(searchParams: URLSearchParams) {
  const keys = [...searchParams.keys()];
  const year = searchParams.get("year");
  if (keys.length !== 1 || keys[0] !== "year" || !year || !/^\d{4}$/.test(year)) {
    return null;
  }

  const numericYear = Number(year);
  return numericYear >= 1000 && numericYear <= 9999 ? numericYear : null;
}

export async function GET(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return loginRequiredResponse();
  }

  const params = new URL(request.url).searchParams;
  const current = new Date().getFullYear();
  const context = parseYearlyReadingContext(params, current - 30, current + 30);
  const year = context?.year ?? parseYear(params);
  if (year === null) {
    return errorResponse(400, "조회 연도가 올바르지 않아요.", "INVALID_CONTENT");
  }

  try {
    const result = context
      ? await getYearlyFortuneForUser(sessionUser.id, year, { love: context.love, career: context.career })
      : await getYearlyFortuneForUser(sessionUser.id, year);
    if (!result.found) {
      return loginRequiredResponse();
    }
    if (!result.profileReady) {
      return NextResponse.json({ success: true, profileReady: false });
    }

    return NextResponse.json({
      success: true,
      profileReady: true,
      walletBalance: result.walletBalance,
      unlocked: result.unlocked,
      unlockId: result.unlockId,
      interpretation: result.interpretation,
      ...(result.unlocked && result.detail ? { detail: result.detail } : {}),
    });
  } catch (error) {
    console.error("신년운세 조회 실패:", error);
    return errorResponse(500, "신년운세를 불러오지 못했어요.");
  }
}
