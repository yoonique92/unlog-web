import { NextResponse } from "next/server";
import { parseFriendSnapshot, parseInviteCode } from "../../../../../lib/friends/registerInput";
import { registerFriendFromPostgres } from "../../../../../lib/server/dataSource/postgresFriendService";
import { isNicknameWithinLimit } from "../../../../../lib/user/nickname";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = parseInviteCode(body?.code);
    const friend = parseFriendSnapshot(body?.friend);

    if (!code) {
      return NextResponse.json(
        { success: false, error: "유효하지 않은 초대입니다.", code: "INVALID_INVITE" },
        { status: 404 }
      );
    }

    if (!friend) {
      return NextResponse.json(
        { success: false, error: "친구 정보가 올바르지 않습니다." },
        { status: 400 }
      );
    }

    if (!isNicknameWithinLimit(friend.name)) {
      return NextResponse.json(
        {
          success: false,
          error: "닉네임은 최대 6자까지 입력할 수 있습니다.",
          code: "NICKNAME_TOO_LONG",
        },
        { status: 400 }
      );
    }

    // 돌려주는 connectionId는 가입한 뒤 이 친구 관계와 회원을 잇는 데 쓴다.
    const result = await registerFriendFromPostgres({ code, friend });
    return result.ok
      ? NextResponse.json(result.response)
      : NextResponse.json(result.error.body, { status: result.error.status });
  } catch (error) {
    console.error("친구 등록 오류:", error);
    return NextResponse.json(
      { success: false, error: "친구 정보를 저장하지 못했습니다." },
      { status: 500 }
    );
  }
}
