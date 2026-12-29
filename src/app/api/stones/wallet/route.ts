import { NextResponse } from "next/server";

import { getSessionUser } from "../../../../lib/server/auth/session";
import { findStoneWalletBalanceForUser } from "../../../../lib/server/db/repositories/stoneReadRepository";
import { errorResponse, loginRequiredResponse } from "../../../../lib/server/api/responses";

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return loginRequiredResponse();
  }

  try {
    const walletBalance = await findStoneWalletBalanceForUser(sessionUser.id);
    if (walletBalance === null) {
      return loginRequiredResponse();
    }

    return NextResponse.json({ success: true, walletBalance });
  } catch (error) {
    console.error("운석 잔액 조회 실패:", error);
    return errorResponse(500, "운석 잔액을 불러오지 못했어요.");
  }
}
