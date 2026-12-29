import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toCurrentCharacterImage } from "./characterImage";

describe("toCurrentCharacterImage", () => {
  it.each(["dragon_character_men", "mouse_character_men", "pig_character_men", "tiger_character_women"])(
    "예전 %s 그림을 지금 있는 파일로 바꾼다",
    (name) => {
      const image = toCurrentCharacterImage(`/image/friends/${name}.png`);
      expect(image).toBe(`/image/friends/${name}.webp`);
      expect(existsSync(`public${image}`)).toBe(true);
    },
  );

  it("공개 사이트 주소가 앞에 붙어도 바꾼다", () => {
    expect(toCurrentCharacterImage("/unlog-web/image/friends/pig_character_men.png")).toBe("/unlog-web/image/friends/pig_character_men.webp");
  });

  it("다른 경로는 그대로 둔다", () => {
    expect(toCurrentCharacterImage("/image/friends/test.png")).toBe("/image/friends/test.png");
    expect(toCurrentCharacterImage("/image/friends/pig_character_men.webp")).toBe("/image/friends/pig_character_men.webp");
  });
});
