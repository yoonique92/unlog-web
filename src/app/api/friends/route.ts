import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/server/auth/session";
import {
  deleteFriendFromPostgres,
  getFriendsFromPostgres,
} from "../../../lib/server/dataSource/postgresFriendService";
import { errorResponse, loginRequiredResponse, serviceResponse } from "../../../lib/server/api/responses";

export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) return loginRequiredResponse();

    return NextResponse.json(await getFriendsFromPostgres(sessionUser.id));
  } catch (error) {
    console.error("친구 목록 조회 오류:", error);
    return errorResponse(500, "친구 목록을 불러오지 못했습니다.");
  }
}

export async function DELETE(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) return loginRequiredResponse();

    const connectionId = new URL(request.url).searchParams.get("connectionId");

    if (!connectionId) {
      return errorResponse(400, "친구 관계 ID가 없습니다.");
    }

    return serviceResponse(await deleteFriendFromPostgres(connectionId, sessionUser.id));
  } catch (error) {
    console.error("친구 삭제 오류:", error);
    return errorResponse(500, "친구를 삭제하지 못했습니다.");
  }
}
