import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { getAuthMeUserFromPostgres } from "../../../../lib/server/dataSource/postgresUserService";
import { loginRequiredResponse } from "../../../../lib/server/api/responses";

export async function GET() {
  const user = await getSessionUser();
  const result = user && (await getAuthMeUserFromPostgres(user.id, user.provider));

  if (!result?.found) {
    return loginRequiredResponse();
  }
  return NextResponse.json(result.response);
}
