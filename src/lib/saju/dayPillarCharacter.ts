const stemColor: Record<string, string> = {
  갑: "푸른",
  을: "푸른",
  병: "붉은",
  정: "붉은",
  무: "황금",
  기: "황금",
  경: "하얀",
  신: "하얀",
  임: "검은",
  계: "검은",
  甲: "푸른",
  乙: "푸른",
  丙: "붉은",
  丁: "붉은",
  戊: "황금",
  己: "황금",
  庚: "하얀",
  辛: "하얀",
  壬: "검은",
  癸: "검은",
};

const branchAnimal: Record<string, string> = {
  자: "쥐",
  축: "소",
  인: "호랑이",
  묘: "토끼",
  진: "용",
  사: "뱀",
  오: "말",
  미: "양",
  신: "원숭이",
  유: "닭",
  술: "개",
  해: "돼지",
  子: "쥐",
  丑: "소",
  寅: "호랑이",
  卯: "토끼",
  辰: "용",
  巳: "뱀",
  午: "말",
  未: "양",
  申: "원숭이",
  酉: "닭",
  戌: "개",
  亥: "돼지",
};

export function getDayPillarCharacterName(dayPillar: string) {
  const color = stemColor[dayPillar.charAt(0)];
  const animal = branchAnimal[dayPillar.charAt(1)];

  return color && animal ? `${color} ${animal}` : null;
}

const STEM_KO: Record<string, string> = {
  甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무",
  己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계",
};

const BRANCH_KO: Record<string, string> = {
  子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사",
  午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해",
};

// 계산 결과는 한자, 캐릭터 표는 한글을 쓰므로 비교 전에 한글 일주로 맞춘다.
export function toKoreanDayPillar(stem: string, branch: string) {
  return `${STEM_KO[stem] ?? stem}${BRANCH_KO[branch] ?? branch}`;
}
