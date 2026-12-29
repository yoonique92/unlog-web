import type { FourPillars } from "./friendRelationship";

export type FriendCharacter = {
  id: string;
  connectionId?: string;
  name: string;
  dayPillar: string;
  pillars?: FourPillars;
  image: string;
};

const PREVIEW_IMAGE_PATH = "/image/friends/preview-v2";

// 오행별 예시 친구
export const fiveElementSampleFriends: FriendCharacter[] = [
  { id: "sample-wood", name: "푸름", dayPillar: "갑자", image: `${PREVIEW_IMAGE_PATH}/pureum-cow.webp` },
  { id: "sample-fire", name: "해나", dayPillar: "병인", image: `${PREVIEW_IMAGE_PATH}/haena-horse.webp` },
  { id: "sample-earth", name: "토리", dayPillar: "무진", image: `${PREVIEW_IMAGE_PATH}/tori-dog.webp` },
  { id: "sample-metal", name: "은결", dayPillar: "경자", image: `${PREVIEW_IMAGE_PATH}/eungyeol-snake.webp` },
  { id: "sample-water", name: "하람", dayPillar: "임해", image: `${PREVIEW_IMAGE_PATH}/haram-hamster.webp` },
];

export function createDevelopmentMockFriends(count: number): FriendCharacter[] {
  return Array.from({ length: count }, (_, index) => {
    const friendNumber = String(index + 1).padStart(2, "0");

    return {
      ...fiveElementSampleFriends[index % fiveElementSampleFriends.length],
      id: `development-mock-friend-${friendNumber}`,
      name: `친구${friendNumber}`,
    };
  });
}
