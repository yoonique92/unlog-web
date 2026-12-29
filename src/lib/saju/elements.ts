import type { FiveElement, PillarPosition } from "./types";

export const PILLAR_POSITIONS: PillarPosition[] = ["year", "month", "day", "hour"];

// 생하는 오행, 나를 생하는 오행, 극하는 오행, 나를 극하는 오행
export const GENERATES: Record<FiveElement, FiveElement> = {
  wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood",
};

export const GENERATED_BY: Record<FiveElement, FiveElement> = {
  wood: "water", fire: "wood", earth: "fire", metal: "earth", water: "metal",
};

export const CONTROLS: Record<FiveElement, FiveElement> = {
  wood: "earth", fire: "metal", earth: "water", metal: "wood", water: "fire",
};

export const CONTROLLED_BY: Record<FiveElement, FiveElement> = {
  wood: "metal", fire: "water", earth: "wood", metal: "fire", water: "earth",
};

export const ELEMENT_LABELS = {
  wood: "목", fire: "화", earth: "토", metal: "금", water: "수",
} as const satisfies Record<FiveElement, string>;
