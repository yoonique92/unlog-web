const STEM_KO: Record<string, string> = {
  甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무",
  己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계",
};

const BRANCH_KO: Record<string, string> = {
  子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사",
  午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해",
};

const STEM_COLOR: Record<string, string> = {
  갑: "푸른", 을: "푸른", 병: "붉은", 정: "붉은", 무: "황금",
  기: "황금", 경: "하얀", 신: "하얀", 임: "검은", 계: "검은",
};

const BRANCH_ANIMAL: Record<string, string> = {
  자: "쥐", 축: "소", 인: "호랑이", 묘: "토끼", 진: "용", 사: "뱀",
  오: "말", 미: "양", 신: "원숭이", 유: "닭", 술: "개", 해: "돼지",
};

// 계산 결과는 한자, 캐릭터와 궁합 표는 한글을 쓰므로 비교 전에 한글로 맞춘다.
export function toKoreanStem(stem: string) {
  return STEM_KO[stem] ?? stem;
}

export function toKoreanBranch(branch: string) {
  return BRANCH_KO[branch] ?? branch;
}

export function toKoreanPillar(pillar: string) {
  return `${toKoreanStem(pillar.charAt(0))}${toKoreanBranch(pillar.charAt(1))}`;
}

export function getDayPillarCharacterName(dayPillar: string) {
  const [stem, branch] = toKoreanPillar(dayPillar);
  const color = STEM_COLOR[stem];
  const animal = BRANCH_ANIMAL[branch];

  return color && animal ? `${color} ${animal}` : null;
}
