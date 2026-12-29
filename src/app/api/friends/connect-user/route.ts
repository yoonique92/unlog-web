import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { connectFriendUserFromPostgres } from "../../../../lib/server/dataSource/postgresFriendService";

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const connectionId = (await request.json())?.connectionId;

    if (!connectionId) {
      return NextResponse.json(
        { success: false, error: "connectionId가 없습니다." },
        { status: 400 }
      );
    }

    const result = await connectFriendUserFromPostgres(connectionId, sessionUser.id);
    return result.ok
      ? NextResponse.json(result.response)
      : NextResponse.json(result.error.body, { status: result.error.status });
  } catch (error) {
    console.error("친구 회원 연결 오류:", error);
    return NextResponse.json(
      { success: false, error: "회원과 친구 관계를 연결하지 못했습니다." },
      { status: 500 }
    );
  }
}
