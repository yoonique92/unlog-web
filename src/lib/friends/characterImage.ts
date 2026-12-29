// 예전에 저장한 친구 정보와 공유 주소에는 지금은 없는 png 경로가 남아 있다.
const OLD_CHARACTER_IMAGE = /(\/image\/friends\/[a-z]+_character_(?:men|women))\.png$/;

export function toCurrentCharacterImage(image: string) {
  return image.replace(OLD_CHARACTER_IMAGE, "$1.webp");
}
