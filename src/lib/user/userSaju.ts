import { getSaju } from "../saju";
import type { UnlogUser } from "./user";

type BirthProfile = Omit<UnlogUser, "name">;

function hasBirthProfile(user: Partial<UnlogUser>): user is BirthProfile {
  return Boolean(
    user.birthDate &&
      user.birthHour !== undefined &&
      user.birthMinute !== undefined &&
      user.calendarType &&
      user.gender,
  );
}

export function calculateUserSaju(user: BirthProfile) {
  return getSaju(
    user.birthDate,
    String(user.birthHour),
    String(user.birthMinute),
    user.calendarType,
    user.gender,
    Boolean(user.birthTimeUnknown),
  );
}

// 생년월일시, 달력, 성별 중 하나라도 비어 있으면 계산하지 않고 null을 돌려준다.
export function getUserSaju(user: Partial<UnlogUser> | null) {
  return user && hasBirthProfile(user) ? calculateUserSaju(user) : null;
}
