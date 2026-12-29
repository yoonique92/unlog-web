import { getSessionUser } from "../../../../lib/server/auth/session";
import { connectFriendUserFromPostgres } from "../../../../lib/server/dataSource/postgresFriendService";
import { errorResponse, loginRequiredResponse, serviceResponse } from "../../../../lib/server/api/responses";

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) return loginRequiredResponse();

    const connectionId = (await request.json())?.connectionId;

    if (!connectionId) {
      return errorResponse(400, "connectionId가 없습니다.");
    }

    return serviceResponse(await connectFriendUserFromPostgres(connectionId, sessionUser.id));
  } catch (error) {
    console.error("친구 회원 연결 오류:", error);
    return errorResponse(500, "회원과 친구 관계를 연결하지 못했습니다.");
  }
}
