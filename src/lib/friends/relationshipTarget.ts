import type { FriendCharacter } from "./sampleFriends";

export type RelationshipTarget = Pick<FriendCharacter, "name" | "dayPillar" | "image" | "pillars">;

const RELATIONSHIP_TARGET_KEY = "unlog-relationship-target";
export const RELATIONSHIP_PATH = "/friends/relationship";

// 주소에 이름과 사주가 드러나지 않도록 탭을 닫을 때까지만 브라우저에 보관한다.
export function saveRelationshipTarget({ name, dayPillar, image, pillars }: RelationshipTarget) {
  sessionStorage.setItem(
    RELATIONSHIP_TARGET_KEY,
    JSON.stringify({ name, dayPillar, image, pillars }),
  );
}

export function readRelationshipTarget(): RelationshipTarget | null {
  try {
    const target = JSON.parse(sessionStorage.getItem(RELATIONSHIP_TARGET_KEY) ?? "null");
    return target?.name && target.dayPillar && target.image ? target : null;
  } catch {
    return null;
  }
}
