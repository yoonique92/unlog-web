import { parseFriendSnapshot, parseInviteCode } from "../../../../../lib/friends/registerInput";
import { registerFriendFromPostgres } from "../../../../../lib/server/dataSource/postgresFriendService";
import { isNicknameWithinLimit } from "../../../../../lib/user/nickname";
import { errorResponse, serviceResponse } from "../../../../../lib/server/api/responses";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = parseInviteCode(body?.code);
    const friend = parseFriendSnapshot(body?.friend);

    if (!code) {
      return errorResponse(404, "유효하지 않은 초대입니다.", "INVALID_INVITE");
    }

    if (!friend) {
      return errorResponse(400, "친구 정보가 올바르지 않습니다.");
    }

    if (!isNicknameWithinLimit(friend.name)) {
      return errorResponse(400, "닉네임은 최대 6자까지 입력할 수 있습니다.", "NICKNAME_TOO_LONG");
    }

    // 돌려주는 connectionId는 가입한 뒤 이 친구 관계와 회원을 잇는 데 쓴다.
    return serviceResponse(await registerFriendFromPostgres({ code, friend }));
  } catch (error) {
    console.error("친구 등록 오류:", error);
    return errorResponse(500, "친구 정보를 저장하지 못했습니다.");
  }
}
