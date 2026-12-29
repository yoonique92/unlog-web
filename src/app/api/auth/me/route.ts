import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { getAuthMeUserFromPostgres } from "../../../../lib/server/dataSource/postgresUserService";

export async function GET() {
  const user = await getSessionUser();
  const result = user && (await getAuthMeUserFromPostgres(user.id, user.provider));

  if (!result?.found) {
    return NextResponse.json(
      { success: false, error: "로그인이 필요합니다." },
      { status: 401 }
    );
  }
  return NextResponse.json(result.response);
}
