import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/server/auth/session";
import {
  deleteFriendFromPostgres,
  getFriendsFromPostgres,
} from "../../../lib/server/dataSource/postgresFriendService";

export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    return NextResponse.json(await getFriendsFromPostgres(sessionUser.id));
  } catch (error) {
    console.error("친구 목록 조회 오류:", error);
    return NextResponse.json(
      { success: false, error: "친구 목록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const connectionId = new URL(request.url).searchParams.get("connectionId");

    if (!connectionId) {
      return NextResponse.json(
        { success: false, error: "친구 관계 ID가 없습니다." },
        { status: 400 }
      );
    }

    const result = await deleteFriendFromPostgres(connectionId, sessionUser.id);
    return result.ok
      ? NextResponse.json(result.response)
      : NextResponse.json(result.error.body, { status: result.error.status });
  } catch (error) {
    console.error("친구 삭제 오류:", error);
    return NextResponse.json(
      { success: false, error: "친구를 삭제하지 못했습니다." },
      { status: 500 }
    );
  }
}
