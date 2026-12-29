import { toKoreanBranch, toKoreanPillar, toKoreanStem } from "../saju/dayPillarCharacter";

// 일간으로 정하는 핵심 성향
const CORE_TYPE: Record<string, string> = {
  갑: "개척형",
  을: "적응형",
  병: "열정형",
  정: "섬세형",
  무: "안정형",
  기: "배려형",
  경: "결단형",
  신: "완벽형",
  임: "자유형",
  계: "감성형",
};

// 60갑자로 정하는 관계 스타일과 강점
const DAY_PILLAR_PROFILE: Record<string, { relationshipStyle: string; strength: string }> = {
  갑자: { relationshipStyle: "독립성", strength: "판단력" },
  을축: { relationshipStyle: "신뢰", strength: "끈기" },
  병인: { relationshipStyle: "의리", strength: "추진력" },
  정묘: { relationshipStyle: "다정함", strength: "공감력" },
  무진: { relationshipStyle: "포용", strength: "책임감" },
  기사: { relationshipStyle: "배려", strength: "관찰력" },
  경오: { relationshipStyle: "솔직함", strength: "실행력" },
  신미: { relationshipStyle: "신중함", strength: "집중력" },
  임신: { relationshipStyle: "친화력", strength: "순발력" },
  계유: { relationshipStyle: "진정성", strength: "관찰력" },
  갑술: { relationshipStyle: "의리", strength: "책임감" },
  을해: { relationshipStyle: "공감", strength: "적응력" },
  병자: { relationshipStyle: "표현력", strength: "창의력" },
  정축: { relationshipStyle: "신뢰", strength: "끈기" },
  무인: { relationshipStyle: "포용", strength: "추진력" },
  기묘: { relationshipStyle: "다정함", strength: "공감력" },
  경진: { relationshipStyle: "진정성", strength: "판단력" },
  신사: { relationshipStyle: "솔직함", strength: "집중력" },
  임오: { relationshipStyle: "표현력", strength: "실행력" },
  계미: { relationshipStyle: "배려", strength: "공감력" },
  갑신: { relationshipStyle: "독립성", strength: "순발력" },
  을유: { relationshipStyle: "신중함", strength: "관찰력" },
  병술: { relationshipStyle: "의리", strength: "책임감" },
  정해: { relationshipStyle: "공감", strength: "창의력" },
  무자: { relationshipStyle: "신뢰", strength: "판단력" },
  기축: { relationshipStyle: "배려", strength: "끈기" },
  경인: { relationshipStyle: "솔직함", strength: "추진력" },
  신묘: { relationshipStyle: "다정함", strength: "관찰력" },
  임진: { relationshipStyle: "포용", strength: "적응력" },
  계사: { relationshipStyle: "표현력", strength: "순발력" },
  갑오: { relationshipStyle: "솔직함", strength: "추진력" },
  을미: { relationshipStyle: "배려", strength: "적응력" },
  병신: { relationshipStyle: "친화력", strength: "순발력" },
  정유: { relationshipStyle: "진정성", strength: "집중력" },
  무술: { relationshipStyle: "신뢰", strength: "책임감" },
  기해: { relationshipStyle: "공감", strength: "포용력" },
  경자: { relationshipStyle: "독립성", strength: "판단력" },
  신축: { relationshipStyle: "신중함", strength: "끈기" },
  임인: { relationshipStyle: "의리", strength: "추진력" },
  계묘: { relationshipStyle: "공감", strength: "관찰력" },
  갑진: { relationshipStyle: "포용", strength: "책임감" },
  을사: { relationshipStyle: "친화력", strength: "적응력" },
  병오: { relationshipStyle: "솔직함", strength: "추진력" },
  정미: { relationshipStyle: "다정함", strength: "공감력" },
  무신: { relationshipStyle: "독립성", strength: "판단력" },
  기유: { relationshipStyle: "신중함", strength: "관찰력" },
  경술: { relationshipStyle: "의리", strength: "책임감" },
  신해: { relationshipStyle: "공감", strength: "창의력" },
  임자: { relationshipStyle: "자유로움", strength: "적응력" },
  계축: { relationshipStyle: "신뢰", strength: "끈기" },
  갑인: { relationshipStyle: "의리", strength: "추진력" },
  을묘: { relationshipStyle: "다정함", strength: "공감력" },
  병진: { relationshipStyle: "포용", strength: "실행력" },
  정사: { relationshipStyle: "표현력", strength: "집중력" },
  무오: { relationshipStyle: "솔직함", strength: "책임감" },
  기미: { relationshipStyle: "배려", strength: "포용력" },
  경신: { relationshipStyle: "독립성", strength: "판단력" },
  신유: { relationshipStyle: "진정성", strength: "집중력" },
  임술: { relationshipStyle: "의리", strength: "적응력" },
  계해: { relationshipStyle: "공감", strength: "창의력" },
};

const STEM_TRAIT: Record<string, string> = {
  갑: "새로운 길을 먼저 발견하고",
  을: "주변의 흐름을 섬세하게 살피고",
  병: "좋아하는 일에는 누구보다 뜨겁고",
  정: "마음속 온기를 조용히 오래 간직하고",
  무: "쉽게 흔들리지 않고 자기 자리를 지키며",
  기: "사람과 상황을 세심하게 돌보고",
  경: "자기만의 기준을 또렷하게 세우고",
  신: "작은 차이도 빠르게 알아차리고",
  임: "넓은 시야로 새로운 가능성을 찾아가고",
  계: "말하지 않은 마음까지 섬세하게 느끼고",
};

const BRANCH_TRAIT: Record<string, string> = {
  자: "필요한 순간에는 누구보다 영리하게 움직여요",
  축: "소중한 것은 천천히 오래 지켜가요",
  인: "소중한 사람은 끝까지 챙겨요",
  묘: "부드러운 방식으로 사람의 마음을 편하게 해줘요",
  진: "큰 목표가 생기면 끝까지 밀고 나가요",
  사: "상황을 빠르게 읽고 가장 좋은 순간을 놓치지 않아요",
  오: "마음이 움직이면 망설이지 않고 먼저 달려가요",
  미: "곁에 있는 사람을 자연스럽게 따뜻하게 감싸줘요",
  신: "새로운 상황에서도 재치 있게 답을 찾아가요",
  유: "좋고 싫은 것이 분명하고 자신만의 매력을 지켜요",
  술: "한번 마음을 준 사람에게는 오래 의리를 지켜요",
  해: "마음을 연 사람에게는 깊고 다정하게 다가가요",
};

const BRANCH_IMAGE: Record<string, string> = {
  자: "/image/friends/mouse_character_men.webp",
  인: "/image/friends/tiger_character_women.webp",
  진: "/image/friends/dragon_character_men.webp",
  해: "/image/friends/pig_character_men.webp",
};

export function getCharacterTraits(dayPillar: string) {
  const koreanDayPillar = toKoreanPillar(dayPillar);
  const profile = DAY_PILLAR_PROFILE[koreanDayPillar];

  return {
    coreType: CORE_TYPE[koreanDayPillar.charAt(0)] ?? "균형형",
    relationshipStyle: profile?.relationshipStyle ?? "신뢰",
    strength: profile?.strength ?? "적응력",
  };
}

export function getCharacterDescription(dayPillar: string) {
  const first =
    STEM_TRAIT[toKoreanStem(dayPillar.charAt(0))] ?? "자신만의 방식으로 세상을 바라보고";
  const second =
    BRANCH_TRAIT[toKoreanBranch(dayPillar.charAt(1))] ?? "소중한 사람과 오래 인연을 이어가요";

  return `${first}, ${second}`;
}

// 아직 그림이 없는 동물은 성별에 맞는 임시 그림을 쓴다.
export function getCharacterImage(dayPillar: string, gender: "male" | "female") {
  const fallbackBranch = gender === "female" ? "인" : "진";
  return BRANCH_IMAGE[toKoreanBranch(dayPillar.charAt(1))] ?? BRANCH_IMAGE[fallbackBranch];
}
