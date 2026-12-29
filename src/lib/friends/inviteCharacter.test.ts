import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { getDayPillarCharacterName, toKoreanPillar } from "../saju/dayPillarCharacter";
import { getCharacterDescription, getCharacterImage, getCharacterTraits } from "./inviteCharacter";

const STEMS = [..."甲乙丙丁戊己庚辛壬癸"];
const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];
const pillars = Array.from({ length: 60 }, (_, i) => `${STEMS[i % 10]}${BRANCHES[i % 12]}`);

it("60갑자는 한자와 한글이 같은 캐릭터로 이어지고 그림 파일이 있다", () => {
  for (const pillar of pillars) {
    const korean = toKoreanPillar(pillar);
    expect(getDayPillarCharacterName(pillar)).toBeTruthy();
    expect(getDayPillarCharacterName(korean)).toBe(getDayPillarCharacterName(pillar));
    expect(getCharacterTraits(korean)).toEqual(getCharacterTraits(pillar));
    expect(getCharacterDescription(korean)).toBe(getCharacterDescription(pillar));
    for (const gender of ["male", "female"] as const) {
      expect(existsSync(`public${getCharacterImage(pillar, gender)}`)).toBe(true);
    }
  }
});

it("알 수 없는 일주는 이름 없이 기본 성향을 쓴다", () => {
  expect(getDayPillarCharacterName("")).toBeNull();
  expect(getCharacterTraits("").coreType).toBe("균형형");
});
