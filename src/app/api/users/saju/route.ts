import { isValidDate } from "../../../../lib/saju/birthDate";
import { getSessionUser } from "../../../../lib/server/auth/session";
import { saveUserSajuProfileToPostgres } from "../../../../lib/server/dataSource/postgresUserService";
import { isNicknameWithinLimit } from "../../../../lib/user/nickname";
import { errorResponse, loginRequiredResponse, serviceResponse } from "../../../../lib/server/api/responses";

type SajuProfile = {
  name: string;
  birthDate: string;
  birthHour: number;
  birthMinute: number;
  birthTimeUnknown?: boolean;
  calendarType: "solar" | "lunar";
  gender: "male" | "female";
};

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return loginRequiredResponse();

  try {
    const body = await request.json();
    const profile: SajuProfile = {
      name: String(body?.name ?? "").trim(),
      birthDate: String(body?.birthDate ?? ""),
      birthHour: body?.birthTimeUnknown ? 12 : Number(body?.birthHour),
      birthMinute: body?.birthTimeUnknown ? 0 : Number(body?.birthMinute),
      birthTimeUnknown: Boolean(body?.birthTimeUnknown),
      calendarType: body?.calendarType,
      gender: body?.gender,
    };

    if (
      !profile.name ||
      !isNicknameWithinLimit(profile.name) ||
      !isValidDate(profile.birthDate) ||
      !Number.isInteger(profile.birthHour) ||
      profile.birthHour < 0 ||
      profile.birthHour > 23 ||
      !Number.isInteger(profile.birthMinute) ||
      profile.birthMinute < 0 ||
      profile.birthMinute > 59 ||
      !["solar", "lunar"].includes(profile.calendarType) ||
      !["male", "female"].includes(profile.gender)
    ) {
      return errorResponse(400, "사주 정보가 올바르지 않습니다.");
    }

    return serviceResponse(await saveUserSajuProfileToPostgres({
      userId: sessionUser.id,
      ...profile,
      birthTimeUnknown: Boolean(profile.birthTimeUnknown),
    }));
  } catch (error) {
    console.error("사주 정보 저장 실패:", error);
    return errorResponse(500, "사주 정보를 저장하지 못했습니다.");
  }
}
