import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { getOrCreateInviteFromPostgres } from "../../../../lib/server/dataSource/postgresFriendService";

// 이미 만든 초대 링크가 있으면 그대로 돌려주고, 없을 때만 새로 만든다.
export async function POST() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    return NextResponse.json(await getOrCreateInviteFromPostgres(sessionUser.id));
  } catch (error) {
    console.error("초대 코드 생성 오류:", error);
    return NextResponse.json(
      { success: false, error: "초대 코드 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
