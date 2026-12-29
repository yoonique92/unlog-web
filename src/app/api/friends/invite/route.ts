import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { getOrCreateInviteFromPostgres } from "../../../../lib/server/dataSource/postgresFriendService";
import { errorResponse, loginRequiredResponse } from "../../../../lib/server/api/responses";

// 이미 만든 초대 링크가 있으면 그대로 돌려주고, 없을 때만 새로 만든다.
export async function POST() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) return loginRequiredResponse();

    return NextResponse.json(await getOrCreateInviteFromPostgres(sessionUser.id));
  } catch (error) {
    console.error("초대 코드 생성 오류:", error);
    return errorResponse(500, "초대 코드 생성 중 오류가 발생했습니다.");
  }
}
