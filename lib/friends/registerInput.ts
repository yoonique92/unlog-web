import { isValidDate } from "../saju/birthDate";
import type { FriendSnapshotInput } from "../server/db/repositories/friendWriteRepository";

type ParsedFriend = FriendSnapshotInput & { birthHour: string; birthMinute: string };

const INVITE_CODE_PATTERN = /^[\w-]{1,64}$/;
const DAY_PILLAR_PATTERN =
  /^(?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]|[갑을병정무기경신임계][자축인묘진사오미신유술해])$/u;
// 외부 주소나 상위 경로를 저장하지 못하도록 사이트 안의 이미지 경로만 받는다.
const IMAGE_PATTERN = /^\/(?:[\w-]+\/)*[\w-]+\.(?:png|webp)$/;
const MAX_CHARACTER_NAME_LENGTH = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= maxLength;
}

function isTimePart(value: unknown, max: number): value is string {
  return value === "" ||
    (typeof value === "string" && /^\d{1,2}$/.test(value) && Number(value) <= max);
}

export function parseInviteCode(value: unknown) {
  return typeof value === "string" && INVITE_CODE_PATTERN.test(value) ? value : null;
}

// 로그인하지 않은 방문자가 보내는 값이므로 정해진 항목과 형식만 통과시킨다.
export function parseFriendSnapshot(value: unknown): ParsedFriend | null {
  if (!isRecord(value)) return null;
  const {
    name, birthDate, birthHour = "", birthMinute = "", birthTimeUnknown,
    calendarType, gender, dayPillar, characterName, image,
  } = value;

  if (
    !isText(name, 50) ||
    typeof birthDate !== "string" || !isValidDate(birthDate) ||
    !isTimePart(birthHour, 23) || !isTimePart(birthMinute, 59) ||
    (birthTimeUnknown !== undefined && typeof birthTimeUnknown !== "boolean") ||
    (calendarType !== undefined && calendarType !== "solar" && calendarType !== "lunar") ||
    (gender !== "male" && gender !== "female") ||
    typeof dayPillar !== "string" || !DAY_PILLAR_PATTERN.test(dayPillar) ||
    !isText(characterName, MAX_CHARACTER_NAME_LENGTH) ||
    typeof image !== "string" || image.length > 200 || !IMAGE_PATTERN.test(image)
  ) {
    return null;
  }

  return {
    name, birthDate, birthHour, birthMinute, birthTimeUnknown,
    calendarType, gender, dayPillar, characterName, image,
  };
}
