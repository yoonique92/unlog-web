import "server-only";

import { errorResponse } from "./api/responses";
import { findFriendConnectionWithProfileById } from "./db/repositories/friendRepository";

// 친구 관계가 없거나 남의 것이면 오류 응답을, 볼 수 있으면 null을 돌려준다.
export async function getFriendAccessError(connectionId: string, userId: string) {
  const connection = await findFriendConnectionWithProfileById(connectionId);
  if (!connection) {
    return errorResponse(404, "친구 관계를 찾을 수 없어요.", "CONNECTION_NOT_FOUND");
  }
  if (connection.ownerUserId !== userId && connection.friendUserId !== userId) {
    return errorResponse(403, "이 친구 관계에 접근할 권한이 없어요.", "FORBIDDEN");
  }
  return null;
}
