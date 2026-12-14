import type {
  CalendarMonth,
  MonthlyCompositeSignal,
  MonthlyCompositeSignals,
  MonthlyFortuneCopy,
} from "./types";

export const MONTHLY_COPY_VERSION = "monthly-copy-v1" as const;

const CORE_DESCRIPTION: Record<string, string> = {
  self_direction: "남들이 재촉하는 속도보다 내가 감당할 수 있는 속도를 지키고 싶어지기도 합니다",
  competing_priorities: "약속과 부탁, 내가 하려던 일이 겹치면 어느 것부터 손대야 할지 망설이게 됩니다",
  output: "머릿속에만 두었던 이야기나 결과물을 누군가에게 보여주고 싶은 마음이 커질 수 있어요",
  expression: "평소라면 삼켰을 말도 이번에는 제대로 전하고 싶다는 생각이 들 수 있어요",
  external_opportunity: "새로운 사람이나 장소가 눈에 들어오면서 평소와 다른 경험을 고르게 될 수도 있습니다",
  practical_management: "일정과 생활비, 집안일처럼 미룰 수 없는 문제가 평소보다 또렷하게 보일 수 있어요",
  pressure: "지켜야 할 약속과 책임이 겹치면 마음은 급한데 쓸 수 있는 시간은 부족하게 느껴집니다",
  structure: "해야 할 일의 순서가 잡혀 있을수록 하루를 훨씬 편하게 보낼 수 있습니다",
  exploration: "익숙한 일만 반복하기보다 새로운 취미나 방법을 직접 알아보고 싶어질 수 있어요",
  learning_support: "책이나 강의, 주변 사람의 조언에서 막혔던 문제를 풀 단서를 얻게 될 수도 있습니다",
};

const CORE_DESCRIPTION_BY_MONTH_THEME: Partial<Record<string, string>> = {
  "1:output": "말로만 설명하던 생각을 글이나 작업물처럼 눈에 보이는 형태로 만들고 싶은 마음이 커질 수 있어요",
  "1:self_direction": "사람들의 반응에 맞춰 서두르기보다, 내가 감당할 수 있는 속도로 이어가는 편이 더 잘 맞습니다",
  "2:practical_management": "미뤄둔 집안일이나 해야 할 일도 갑자기 신경 쓰이기 시작할 수 있어요",
  "2:structure": "하루에 꼭 지킬 순서만 정해두어도 마음이 한결 가벼워집니다",
  "3:pressure": "지켜야 할 약속과 책임이 겹치면 마음은 급한데 쓸 수 있는 시간은 부족하게 느껴질 수 있어요",
  "5:pressure": "지켜야 할 약속과 책임이 겹치면 마음은 급한데 쓸 수 있는 시간은 부족하게 느껴질 수 있어요",
  "6:learning_support": "책이나 강의에서 막혔던 문제를 풀 단서를 얻거나, 주변의 설명이 유난히 잘 이해될 수도 있습니다",
  "6:exploration": "알게 된 내용을 다른 취미나 일상에도 써보고 싶어져 관심 범위가 조금씩 넓어질 수 있어요",
  "9:self_direction": "남들이 재촉하더라도 내 눈에 걸리는 대목은 충분히 다듬은 뒤 마치고 싶어지기도 합니다",
  "9:output": "누군가에게 보여줄 날짜가 가까워질수록 평소에는 넘겼을 작은 부분까지 더 신경 쓰일 수 있어요",
  "11:output": "사람들과 나누고 싶었던 이야기나 결과물을 직접 보여주고 싶은 마음이 커질 수 있습니다",
  "11:practical_management": "일정과 생활비, 집안일처럼 미룰 수 없는 문제도 또렷하게 보이기 시작해요",
  "12:practical_management": "고정비와 이미 잡힌 약속을 떠올리면 마음에 드는 것을 바로 고르기는 어려울 수 있어요",
  "12:external_opportunity": "낯선 장소나 새로운 취미에는 평소보다 쉽게 눈길이 갈 수도 있습니다",
};

const HEADLINE_BY_CORE_PAIR: Record<string, string> = {
  "output|self_direction": "다듬어온 결과물을 공개할 준비",
  "practical_management|structure": "지출과 일정, 동시에 챙겨야 할 것",
  "external_opportunity|pressure": "반가운 연락에도 만남의 여유는 필요해요",
  "structure|competing_priorities": "계획에 끼어든 변수부터 조정하기",
  "pressure|learning_support": "휴식 중에 생긴 새로운 관심사",
  "learning_support|exploration": "익숙한 방식 옆에 더해보는 배움",
  "exploration|self_direction": "새 경험을 즐기되 혼자만의 시간도",
  "competing_priorities|expression": "참고 넘겼던 말을 나눌 기회",
  "self_direction|output": "마지막 손질에 마음이 가는 이유",
  "expression|competing_priorities": "전하고 싶은 말과 상대의 반응 사이",
  "output|practical_management": "사람들과의 약속에 내 시간도 남겨두기",
  "practical_management|external_opportunity": "마음에 드는 선택, 지갑부터 확인",
};

const HEADLINE_ACTION: Record<string, string> = {
  self_direction: "내 속도와 주변의 속도 사이",
  competing_priorities: "마음에 걸리는 두 가지 선택",
  output: "완성도를 살피며 결과물을 보여줄 준비",
  expression: "어디서부터 말을 꺼내면 좋을까?",
  external_opportunity: "낯선 제안은 한 걸음씩 확인",
  practical_management: "챙겨야 할 일이 많을수록 순서부터",
  pressure: "약속을 지키면서도 쉬어갈 여유",
  structure: "변수에 맞춰 계획을 다시 정리",
  exploration: "새로운 관심사에 눈길이 가는 때",
  learning_support: "지금 궁금한 것부터 배워보기",
};

const MONTH_LEADS: Record<CalendarMonth, string> = {
  1: "그동안 혼자 다듬어온 결과가 어느 정도 모이면, 부족한 부분보다 먼저 공개할 수 있는 모습이 눈에 들어오기 시작해요",
  2: "돈 쓸 곳과 해야 할 일이 함께 늘어나면, 평소에는 괜찮던 일정도 유난히 빠듯하게 느껴질 수 있어요",
  3: "반가운 연락과 모임이 이어져도 모두 응하다 보면, 사람을 만나는 즐거움보다 피로가 먼저 쌓일 수 있습니다",
  4: "계획해둔 일 사이로 갑작스러운 약속이나 집안일이 들어오면, 하루의 순서를 몇 번이고 바꾸게 될 수 있어요",
  5: "쉬려고 자리를 잡은 순간에도 책이나 강의, 새로운 취미가 눈에 들어와 마음이 다시 바빠질 수 있습니다",
  6: "익숙한 방식으로도 충분히 해낼 수 있지만, 새로 배운 방법이 생각보다 재미있고 잘 맞게 느껴질 수 있어요",
  7: "밖에서는 사람과 경험을 즐기다가도 집에 돌아오면 말없이 혼자 있고 싶은 마음이 커질 수 있습니다",
  8: "그동안 참고 넘긴 말이 자꾸 떠오르면, 이번에는 모른 척하기보다 제대로 이야기하고 싶어질 수 있어요",
  9: "끝이 보이기 시작하면 오히려 평소에는 넘겼을 작은 부분이 자꾸 눈에 들어올 수 있어요",
  10: "하고 싶은 말은 분명한데 상대의 반응까지 생각하다 보면, 막상 입을 여는 순간이 늦어질 수 있습니다",
  11: "연락과 약속이 이어질수록 즐거운 마음과 별개로 혼자 쓸 시간이 부족하다는 생각이 들 수 있어요",
  12: "마음에 드는 물건이나 해보고 싶은 일이 생기면 지갑을 열기 전에 남은 생활비부터 확인하게 될 수 있습니다",
};

const MONTH_CORE_BRIDGES: Record<CalendarMonth, [string, string]> = {
  1: ["이때", "다만"],
  2: ["그러다 생각지 못한 지출까지 생기면", "이럴 때"],
  3: ["사람을 만날 때는", "한편으로는"],
  4: ["일정을 다시 맞추려 하면", "그 와중에도"],
  5: ["마음이 바빠질수록", "그러면서도"],
  6: ["배운 것을 써보는 동안에는", "동시에"],
  7: ["새 경험을 즐기는 동안에도", "집으로 돌아오면"],
  8: ["대화를 시작하려 하면", "다만"],
  9: ["마지막 손질에 들어가면", "특히"],
  10: ["말을 고르는 사이에는", "그렇다고"],
  11: ["만남이 잦아질수록", "그 사이에도"],
  12: ["돈을 쓸 곳을 고를 때는", "한편"],
};

const RELATION_BRIDGE: Record<CalendarMonth, string> = {
  1: "처음에는",
  2: "생활이 자리를 잡으면",
  3: "연락이 잦아지면",
  4: "예정이 달라지는 순간에는",
  5: "관심사가 늘어날수록",
  6: "새 방법을 익히는 동안에는",
  7: "바깥 활동이 많아지면",
  8: "대화가 깊어질수록",
  9: "결과를 다듬는 과정에서는",
  10: "말할 기회가 생기면",
  11: "약속이 이어질수록",
  12: "지출할 곳을 고르다 보면",
};

const BACKGROUND_BRIDGE: Record<CalendarMonth, string> = {
  1: "시간이 지나면서",
  2: "그래서 하루를 돌아보면",
  3: "다만 사람 사이에서는",
  4: "그러다 보면",
  5: "특히 쉬는 시간에는",
  6: "배운 것을 써보려 할 때는",
  7: "반면 집으로 돌아오면",
  8: "가까운 관계에서는 오히려",
  9: "눈에 보이는 결과 앞에서는",
  10: "상대의 반응을 기다리는 동안에는",
  11: "여러 사람을 만나다 보면",
  12: "한 해를 마무리할 즈음에는",
};

const DAEUN_BRIDGE: Record<CalendarMonth, string> = {
  1: "조금 더 길게 보면",
  2: "앞으로도 이 생활을 이어가려면",
  3: "관계가 이어지는 모습을 보면",
  4: "오래 가져갈 선택에서는",
  5: "관심사를 오래 이어가려면",
  6: "배움을 생활에 붙이려면",
  7: "새 경험이 자리를 잡으려면",
  8: "관계를 오래 편하게 이어가려면",
  9: "내 방식을 꾸준히 지키려면",
  10: "대화가 끝난 뒤까지 생각하면",
  11: "약속이 계속 이어질 때는",
  12: "새해까지 가져갈 선택이라면",
};

const MONTH_CLOSINGS: Record<CalendarMonth, string> = {
  1: "처음부터 완벽을 바라기보다 지금 완성된 부분부터 선보이면, 무엇을 더 이어갈지도 훨씬 또렷해져요",
  2: "당장 나갈 돈과 뒤로 미뤄도 되는 일을 먼저 나눠두면, 바쁜 와중에도 중요한 일을 놓치지 않게 돼요",
  3: "모든 연락에 바로 답하려 하지 말고 내가 편하게 응할 수 있는 만남부터 고르면, 사람 사이에서도 여유를 지키기 쉬워요",
  4: "처음 세운 계획을 억지로 붙들기보다 달라진 일정까지 반영해 다시 짜면, 하루를 훨씬 수월하게 이어갈 수 있어요",
  5: "쉬는 시간까지 배움으로 채우기보다 지금 가장 궁금한 한 가지만 골라야, 지치지 않고 재미도 오래갑니다",
  6: "새 방법을 바로 정답으로 삼지 않고 익숙한 방식과 나란히 써보면, 내 생활에 남길 것이 분명해집니다",
  7: "외출이 이어지는 날 사이에 아무 약속도 없는 시간을 남겨두면, 즐거움과 피로를 함께 감당하기가 수월해요",
  8: "상대가 알아서 이해하길 기다리기보다 내가 기대한 부분부터 차분히 꺼내면, 대화가 불필요하게 어긋나는 일을 줄일 수 있어요",
  9: "내놓는 시점을 조금 늦추더라도 눈에 밟히는 곳을 한 번 더 다듬는 쪽이 마음에도 오래 남습니다",
  10: "답을 서두르지 말고 꼭 전하고 싶은 말부터 골라두면, 신중함이 답답한 침묵으로 남는 일을 줄일 수 있어요",
  11: "모든 만남에 같은 시간을 쓰기보다 오래 보고 싶은 사람과 약속부터 남겨두면, 내 시간도 함께 지키기 좋습니다",
  12: "마음에 드는 것일수록 실제로 얼마나 자주 쓸지 한 번 더 떠올리면, 즐거움도 챙기고 생활비 부담도 덜 수 있어요",
};

const MONTH_TIPS: Record<CalendarMonth, string> = {
  1: "새 계획을 더하기 전에, 지금 완성된 것 중 무엇부터 보여줄지 정해두면 시작하기가 한결 수월합니다.",
  2: "지출과 일정이 겹칠수록 꼭 해야 하는 일부터 순서를 정해두는 편이 좋습니다.",
  3: "반가운 연락이라도 바로 약속부터 잡기보다, 내가 편하게 쓸 수 있는 시간을 먼저 확인하세요.",
  4: "조건이 달라졌다면 처음 약속을 억지로 붙들지 말고, 바뀐 일정까지 함께 알려두면 서로 맞추기 수월해요.",
  5: "궁금한 것이 많아도 쉬는 시간을 빼앗지 않는 범위에서 시작해야 오래 즐길 수 있습니다.",
  6: "관심 있던 책이나 강의 하나를 익숙한 생활 안에서 먼저 써보면, 내게 맞는 방법인지 금방 알 수 있습니다.",
  7: "일정이 몰린 날 뒤에는 일부러 빈 시간을 남겨두어야, 중요한 약속도 무리 없이 지킬 수 있어요.",
  8: "가까운 사람과 나눌 말이 있다면 결론부터 재촉하지 말고, 서로 무엇을 기대했는지부터 확인하는 편이 좋습니다.",
  9: "결과를 내놓기 전 눈에 밟히는 부분을 한 번만 더 살피면, 끝내고도 아쉬움이 남는 일을 줄일 수 있어요.",
  10: "바로 답해야 한다는 마음을 내려놓고 꼭 전할 말을 한 문장으로 골라두면, 대화를 이어가기 한결 수월합니다.",
  11: "연락과 모임이 겹칠수록 오래 이어가고 싶은 약속부터 시간을 남겨두는 게 내 여유를 지키는 데 도움이 됩니다.",
  12: "새 물건이나 경험에 돈을 쓰기 전, 남은 생활비와 실제로 누릴 시간을 함께 살펴보는 편이 좋습니다.",
};

const ANNUAL_DESCRIPTION: Record<string, string> = {
  annual_theme_reinforced: "평소 관심을 두던 것과 눈앞의 선택이 같은 방향을 가리켜, 생각만 하던 일을 실제 생활에 옮기기 좋아요",
  annual_theme_contrasted: "계속 해오던 방식과 새로 생긴 일정이 서로 다른 쪽을 가리켜, 둘 사이의 순서를 다시 잡아야 할 수 있습니다",
  annual_pressure_intensified: "미뤄둔 약속이나 지출까지 한꺼번에 떠오르면 마음이 급해질 수 있으니, 지금 꼭 필요한 것부터 가리는 게 좋아요",
  annual_theme_redirected: "원래 생각했던 것과 다른 관심사가 눈에 들어올 수 있어, 전부 바꾸기보다 가볍게 경험해보는 쪽이 편합니다",
  annual_pace_supported: "평소 생활 방식과 눈앞의 일정이 잘 맞아, 익숙한 리듬을 유지하는 것만으로도 충분히 이어갈 수 있어요",
};

const ANNUAL_REINFORCED_BY_MONTH: Partial<Record<CalendarMonth, string>> = {
  1: "오래 마음에 두었던 일이 실제 모습을 갖추기 시작해, 생각만 하던 것을 작업으로 옮기기 좋아요",
  2: "돈과 시간을 써야 할 곳이 한꺼번에 또렷해져, 뒤로 미뤄둔 일까지 함께 챙기게 될 수 있어요",
  12: "미뤄두었던 물건이나 경험이 현실적인 선택지로 들어오면서, 어디에 돈을 쓸지도 평소보다 분명해질 수 있어요",
};

const DAEUN_DESCRIPTION: Record<string, string> = {
  long_term_theme_reinforced: "새로 알게 된 방법이나 사람을 이후의 생활에서도 다시 찾게 될 수 있어요",
  long_term_theme_contrasted: "오래 유지해 온 생활 습관과 새 일정이 잘 맞지 않을 수 있어, 둘을 한꺼번에 챙기면 금방 지칠 수 있습니다",
  temporary_transition: "평소와 다른 사람이나 경험이 잠시 들어올 수 있으니, 호기심과 오래 가져갈 선택을 구분할 필요가 있습니다",
  pressure_overlap: "이미 지키고 있는 약속 위로 부탁이 더해지면 여유가 줄 수 있어, 혼자 감당할 범위를 넘지 않는 게 중요해요",
  stability_support: "익숙한 생활 리듬과 눈앞의 일정이 잘 맞아, 하던 방식을 유지하는 쪽이 오히려 편합니다",
};

const NATAL_RELATION_SCENE: Partial<Record<string, string>> = {
  "1:tension": "처음 결과를 건넬 때는 오래 알고 지낸 사람의 기대와 내가 담고 싶은 모습이 다를 수 있어, 어느 선까지 드러낼지 고민하게 될 수 있습니다",
  "2:connection": "혼자 맞추려던 일정도 주변 사람과 시간을 나누어 보면, 쌓아둔 일을 생각보다 수월하게 처리할 수 있어요",
  "3:connection": "연락이 잦아지면 예전부터 편하게 지내던 사람과 다시 가까워지거나, 주변의 도움으로 미뤄둔 일을 풀게 될 수 있어요",
  "4:tension": "예정이 달라지면 혼자 쓰려던 시간과 새로 생긴 일이 부딪힐 수 있어, 어느 쪽에 시간을 먼저 쓸지 정해야 할 수 있습니다",
  "5:connection": "새로 궁금해진 내용을 익숙한 취미나 일상에 가볍게 적용해보면, 혼자 알아볼 때 놓친 부분을 발견하기 쉬워요",
  "6:connection": "익숙한 사람에게 새로 배운 방법을 설명하거나 함께 써보면, 혼자 익힐 때 놓친 부분을 쉽게 발견할 수 있어요",
  "7:connection": "밖에서 알게 된 사람이나 방법이 혼자 보내는 시간을 더 편하게 만드는 데 도움이 될 수도 있어요",
  "9:connection": "마무리 전에 믿을 만한 사람에게 한 번 보여주면, 혼자 볼 때 지나친 빈틈과 잘된 부분을 함께 확인할 수 있어요",
  "10:connection": "혼자 생각을 거듭하기보다 믿을 만한 사람에게 먼저 말을 꺼내보면, 전하고 싶은 내용을 차분히 가려내기 쉬워요",
  "11:connection": "연락이 이어질수록 오래 알고 지낸 사람의 도움으로 미뤄둔 일을 풀거나, 준비해온 것을 보여줄 기회가 생길 수 있어요",
  "12:connection": "평소 내 소비 습관을 아는 사람과 이야기해보면, 순간의 호기심인지 오래 누릴 선택인지 구분하기 쉬워요",
};

const BACKGROUND_RELATION_SCENE: Partial<Record<string, string>> = {
  "1:daeun:connection": "이번에 받은 반응은 한 번으로 끝나지 않고, 앞으로 무엇을 더 다듬을지 알려주는 참고가 될 수 있어요",
  "2:daeun:friction": "기존 일정에 새로 해야 할 일까지 겹치면 사소한 불편이 반복될 수 있으니, 서로 가능한 시간을 미리 맞춰둘 필요가 있습니다",
  "3:annual:friction": "만날 사람이 늘어나면 이미 잡힌 일정과 새 약속이 부딪힐 수 있으니, 누구에게 어느 시간을 쓸지 미리 말해둘 필요가 있습니다",
  "3:daeun:long_term_theme_reinforced": "그 과정에서 알게 된 사람이나 관심사는 한 번의 만남으로 끝나지 않고, 이후에도 다시 찾게 될 수 있어요",
  "4:annual:connection": "갑작스러운 일정 속에서도 전에 익힌 방법이나 주변의 도움을 활용하면, 계획을 전부 포기하지 않고 이어갈 수 있어요",
  "4:daeun:temporary_transition": "평소와 다른 제안까지 더해질 수 있지만, 잠깐의 호기심인지 오래 가져갈 일인지는 따로 살펴야 합니다",
  "5:daeun:long_term_theme_reinforced": "직접 써본 방법 가운데 생활을 편하게 만든 것은 한때의 관심으로 끝나지 않고 오래 남을 수 있어요",
  "6:annual:tension": "관심 가는 것과 당장 익혀야 하는 방법이 다를 수 있어, 흥미만 좇기보다 지금 필요한 내용도 함께 살펴야 합니다",
  "9:annual:adjustment": "처음 생각한 마감과 실제 손볼 분량이 달라질 수 있어, 내놓을 날짜보다 남은 작업부터 다시 세어보는 게 좋아요",
  "9:daeun:connection": "이번에 꼼꼼하게 다듬어 둔 방식은 비슷한 일을 다시 맡았을 때 시간을 줄여주는 요령으로 남을 수 있어요",
  "6:daeun:long_term_theme_reinforced": "이번에 알게 된 내용을 일상에서 자주 써보면 한 번의 호기심으로 끝나지 않고, 오래 쓰는 습관이 될 수도 있습니다",
  "7:annual:connection": "새로 만난 사람이나 경험에서 얻은 즐거움이 평소 생활에도 이어지면, 다음 외출을 고르는 기준이 분명해질 수 있어요",
  "7:daeun:temporary_transition": "다만 새로운 일정이 모두 오래 남는 것은 아니므로, 즐거웠던 일과 계속 시간을 쓰고 싶은 일을 구분할 필요가 있습니다",
  "8:annual:connection": "대화를 꺼내고 나면 예전에 함께 해결했던 방식이 떠올라, 이번에도 어디서부터 맞춰야 할지 찾기 쉬워요",
  "8:daeun:connection": "서로 기대한 부분을 말로 확인하면 한 번의 대화로 끝나지 않고, 이후 비슷한 상황에서도 덜 어긋날 수 있습니다",
  "10:daeun:connection": "생각을 말로 옮기는 과정에서 상대의 도움을 받으면, 혼자 고민할 때보다 표현할 순서가 분명해질 수 있어요",
  "11:annual:connection": "사람들과 준비해온 이야기를 나누다 보면 새로운 약속이 생길 수 있지만, 이미 잡힌 일정과 함께 챙길 수 있는지도 살펴야 합니다",
  "11:daeun:tension": "모임이 계속 이어지면 원래 하려던 일과 새 약속 사이에서 망설일 수 있으니, 오래 보고 싶은 관계부터 시간을 남겨둘 필요가 있어요",
  "12:daeun:temporary_transition": "새해까지 비용이 이어지는 선택이라면 한 번의 결제만 보지 말고, 이후에 들어갈 시간과 유지비도 함께 따져봐야 합니다",
};

function chooseSignals(signals: MonthlyCompositeSignal[]) {
  const bySource = (source: MonthlyCompositeSignal["source"]) =>
    signals.filter((signal) => signal.source === source);
  const core = bySource("monthly_core");
  const coreTenGods = core.filter(({ id }) => id.includes("-stem-") || id.includes("-branch-"));
  const preferRelation = (source: "annual_monthly" | "daeun_monthly") => {
    const candidates = bySource(source);
    return candidates.find(({ evidence }) =>
      evidence.some((item) => item.source === "canonical_relation")) ?? candidates[0];
  };

  return [
    ...coreTenGods.slice(0, 2),
    bySource("natal_monthly")[0],
    preferRelation("annual_monthly"),
    preferRelation("daeun_monthly"),
    bySource("annual_daeun_monthly")[0],
  ].filter((signal): signal is MonthlyCompositeSignal => Boolean(signal));
}

function relationSentence(signal: MonthlyCompositeSignal | undefined, month: CalendarMonth) {
  if (!signal) {
    if (month === 8) {
      return "대화를 시작한 뒤에는 상대가 바로 답을 내놓지 않더라도, 먼저 서로의 기대를 확인하는 것만으로도 다음 말을 이어가기 쉬워요";
    }
    return `${RELATION_BRIDGE[month]} 평소 생활 방식과 새 일정 사이에 큰 충돌이 적어, 앞에서 정한 순서를 차분히 유지하는 것만으로도 충분해요`;
  }
  const scene = NATAL_RELATION_SCENE[`${month}:${signal.kind}`];
  if (scene) return scene;

  const evidence = signal.evidence.find((item) => item.source === "canonical_relation");
  const position = evidence?.source === "canonical_relation"
    ? evidence.members.find(({ layer }) => layer === "natal")?.pillarPosition
    : undefined;
  const familiarPattern = position === "day"
    ? "평소 편하게 해오던 방식"
    : position === "month"
      ? "반복해 온 일상과 주변 사람들의 일정"
      : position === "year"
        ? "오래 이어온 관계나 익숙한 약속"
        : position === "hour"
          ? "혼자 보내려던 시간과 세부 일정"
          : "평소의 생활 리듬";
  if (signal.kind === "connection") {
    return `${RELATION_BRIDGE[month]} ${familiarPattern}에 지금 생긴 일이 무리 없이 이어져, 전에 해본 방식이나 주변의 도움으로 막힌 대목을 풀기 쉬워요`;
  }
  if (signal.kind === "tension") {
    return `${RELATION_BRIDGE[month]} ${familiarPattern}과 지금 생긴 일이 서로 다른 것을 요구해, 어느 쪽에 시간을 더 써야 할지 고민하게 될 수 있습니다`;
  }
  if (signal.kind === "adjustment") {
    return `${RELATION_BRIDGE[month]} ${familiarPattern}에 맞추려던 순서가 달라져, 중간에 약속이나 계획을 고쳐 잡게 될 수도 있습니다`;
  }
  return `${RELATION_BRIDGE[month]} ${familiarPattern}에서 비슷한 불편이 되풀이될 수 있으니, 혼자 넘겨짚기보다 말로 확인하는 편이 편해요`;
}

function backgroundSentence(
  signal: MonthlyCompositeSignal | undefined,
  layer: "annual" | "daeun",
  month: CalendarMonth,
) {
  const bridge = layer === "annual" ? BACKGROUND_BRIDGE[month] : DAEUN_BRIDGE[month];
  if (!signal) {
    return layer === "daeun"
      ? `${bridge} 먼 훗날까지 답을 내리기보다 지금 지켜야 할 일정과 관계부터 보는 쪽이 편해요`
      : `${bridge} 멀리 내다보기보다 이미 잡힌 약속과 지금 고를 수 있는 것부터 살펴보면 됩니다`;
  }
  const relationScene = BACKGROUND_RELATION_SCENE[`${month}:${layer}:${signal.kind}`]
    ?? BACKGROUND_RELATION_SCENE[`${month}:${layer}:${signal.theme}`];
  if (relationScene) return relationScene;

  const descriptions = layer === "annual" ? ANNUAL_DESCRIPTION : DAEUN_DESCRIPTION;
  const directRelation = signal.evidence.some((item) => item.source === "canonical_relation");
  if (
    layer === "annual"
    && !directRelation
    && signal.theme === "annual_theme_reinforced"
    && ANNUAL_REINFORCED_BY_MONTH[month]
  ) {
    return `${bridge} ${ANNUAL_REINFORCED_BY_MONTH[month]}`;
  }
  if (!directRelation && descriptions[signal.theme]) {
    return `${bridge} ${descriptions[signal.theme]}`;
  }
  const relationText = signal.kind === "connection"
    ? "잘 어울려 한곳에서 익힌 방법이나 얻은 도움을 다른 일에도 써볼 수 있어요"
    : signal.kind === "tension"
      ? "엇갈리면서 원래 하려던 것과 지금 필요한 것 사이에서 망설이게 될 수 있습니다"
      : signal.kind === "adjustment"
        ? "예상과 다른 순서로 이어질 수 있어, 큰 결론보다 당장 잡힌 약속부터 다시 맞추는 게 좋아요"
        : "겹치면서 사소한 불편이 되풀이될 수 있으니 서로 기대하는 바를 말로 확인할 필요가 있습니다";
  const subject = layer === "annual" ? "계속 마음에 두었던 일과 지금 고를 수 있는 일이" : "평소 지켜온 습관과 새로 생긴 약속이";
  return `${bridge} ${subject} ${relationText}`;
}

function multiLayerSentence(signal: MonthlyCompositeSignal | undefined) {
  if (!signal) return null;
  return "따로 생각했던 사람과 일정이 한자리에서 얽히면, 무엇을 먼저 챙겨야 할지도 오히려 분명해질 수 있어요";
}

// Each title describes the selected core theme in the context of the same
// existing relationship signal. The alternatives are presentation choices only.
const HEADLINE_CONNECTION: Record<string, string[]> = {
  self_direction: ["내 기준을 지키며 힘을 보태는 관계", "함께하더라도 내 속도는 존중받아야 해요"],
  competing_priorities: ["우선순위가 다른 사람과 조율하는 선택", "여러 선택지, 함께 따져볼 조건"],
  output: ["함께 다듬고 나누는 결과물", "결과를 보여주고 의견을 구하기"],
  expression: ["서로의 생각을 주고받는 대화", "표현을 나누면 보이는 다른 관점"],
  external_opportunity: ["새 제안을 함께 검토하는 과정", "낯선 기회에 의견을 더하는 과정"],
  practical_management: ["현실적인 조건부터 함께 맞추기", "시간과 비용에 관한 공동의 기준"],
  pressure: ["부담은 나누고 쉴 여유는 남기기", "혼자 떠안지 않아도 될 몫"],
  structure: ["서로 맞춰가는 일정과 약속", "각자의 계획을 한자리에 놓고"],
  exploration: ["관심사를 함께 탐색하는 즐거움", "새로운 경험에 다른 시선 더하기"],
  learning_support: ["서로 배우고 나누는 즐거움", "함께 익히며 넓혀가는 배움"],
};
const HEADLINE_ANNUAL_TENSION: Record<string, string[]> = {
  self_direction: ["주변의 변화 속에서 내 기준을 지켜요", "흔들리는 일정에도 내 속도는 중요해요"],
  competing_priorities: ["겹치는 선택, 무엇부터 챙길까?", "예정과 달라진 일의 우선순위"],
  output: ["계획이 바뀌어도 결과물의 완성도는 중요해요", "예상 밖의 변수와 마무리의 기준"],
  expression: ["달라진 상황에 맞춰 표현을 고르기", "계획이 어긋날 때 필요한 대화"],
  external_opportunity: ["새 제안과 기존 일정 사이에서", "예정에 없던 기회의 조건부터"],
  practical_management: ["변수가 생길수록 시간과 비용부터", "달라진 조건에 맞는 현실적인 관리"],
  pressure: ["예상 밖의 부담, 무리하지 않는 선택", "추가 일정과 휴식 사이의 선택"],
  structure: ["계획과 약속을 새로 맞춰야 할 때", "예정이 바뀌면 순서도 다시 정리"],
  exploration: ["새 관심사에 흔들리는 기존 계획", "관심은 넓히되 일정은 조정하기"],
  learning_support: ["배움과 기존 일정의 균형", "새로 배우고 싶은 것의 우선순위"],
};
const HEADLINE_DAEUN_TENSION: Record<string, string[]> = {
  self_direction: ["내 방식과 늘어나는 부담 사이", "혼자 감당할 수 있는 범위부터"],
  competing_priorities: ["두 가지 책임을 모두 떠안지 않기", "겹친 선택에 필요한 부담 조절"],
  output: ["완성도를 높이되 무리하지 않는 마무리", "결과에 대한 부담과 마무리"],
  expression: ["부담이 쌓일수록 솔직한 표현이 필요해요", "말하지 못한 마음과 책임의 무게"],
  external_opportunity: ["새 제안의 부담까지 함께 따져보기", "기회를 고를 때 감당할 몫도 살피기"],
  practical_management: ["관리할 일이 쌓이면 비용과 시간부터", "부담이 커지기 전 현실적인 범위 설정"],
  pressure: ["책임의 무게를 덜어낼 여유", "무리해서 모든 약속을 지킬 필요는 없어요"],
  structure: ["늘어난 책임에 맞춰 약속 재조정", "지킬 계획과 덜어낼 일 나누기"],
  exploration: ["관심사를 넓히되 부담은 줄이기", "새 경험을 감당할 여유가 있는지"],
  learning_support: ["배움에 욕심내기보다 꾸준할 분량", "배움 사이에 남겨둘 휴식 시간"],
};

function buildHeadline(selected: MonthlyCompositeSignal[], used: Set<string>) {
  const core = selected.filter(({ source }) => source === "monthly_core");
  const theme = core[0]?.theme ?? "";
  const second = core[1]?.theme ?? "";
  const paired = HEADLINE_BY_CORE_PAIR[`${theme}|${second}`];
  const action = HEADLINE_ACTION[theme] ?? "어디서부터 시작할지 정리하기";
  const annual = selected.find(({ source }) => source === "annual_monthly");
  const daeun = selected.find(({ source }) => source === "daeun_monthly");
  const relationCopy =
    annual?.kind === "tension" || annual?.kind === "adjustment"
      ? HEADLINE_ANNUAL_TENSION[theme]
      : daeun?.kind === "tension" || daeun?.kind === "friction"
        ? HEADLINE_DAEUN_TENSION[theme]
        : annual?.kind === "connection" || daeun?.kind === "connection"
          ? HEADLINE_CONNECTION[theme]
          : undefined;
  const candidates = [paired, ...(relationCopy ?? []), action, ...(HEADLINE_CONNECTION[theme] ?? []).filter(() => Boolean(annual?.kind === "connection" || daeun?.kind === "connection"))].filter((title): title is string => Boolean(title));
  const chosen = candidates.find(title => !used.has(title)) ?? candidates[0];
  used.add(chosen);
  return chosen;
}


// Reading Policy V1: a calendar number is not evidence of a life event.
// Retain the previously authored month scenes when both selected themes match.
const MONTH_THEME_PAIR: Record<CalendarMonth,string> = {
 1:"output|self_direction",2:"practical_management|structure",
 3:"external_opportunity|pressure",4:"structure|competing_priorities",
 5:"pressure|learning_support",6:"learning_support|exploration",
 7:"exploration|self_direction",8:"competing_priorities|expression",
 9:"self_direction|output",10:"expression|competing_priorities",
 11:"output|practical_management",12:"practical_management|external_opportunity"
};
const THEME_LEADS: Record<string,string> = {
 self_direction:"이번 달에는 주변에서 원하는 방식과 스스로 편하게 해낼 수 있는 방식이 다를 수 있어요. 직접 선택할 수 있는 일부터 살펴볼 만합니다",
 competing_priorities:"여러 사람의 요청과 원래 하려던 일이 같은 시간에 겹치기 쉬운 달이에요. 선택의 순서를 정해야 할 때 무엇을 먼저 끝낼지 생각해 볼 필요가 있습니다",
 output:"생각만 해두었던 내용을 글이나 작업물로 표현하고 싶어질 수 있어요. 그동안 준비한 것을 어디까지 보여줄 수 있는지 살펴볼 만합니다",
 expression:"이번 달에는 이전에 말하지 않았던 의견을 표현하고 싶어질 수 있어요. 전하려는 내용과 실제 상대가 받아들이는 방식의 차이에 주목해 보세요",
 external_opportunity:"익숙한 일정 밖에 관심을 둘 만한 활동이나 제안이 눈에 들어올 수 있어요. 새로운 경험을 기존 생활에 더할 수 있는지 알아가는 달입니다",
 practical_management:"이번 달에는 생활비와 일정처럼 미뤄둔 현실적인 일이 눈에 들어올 수 있어요. 시간이나 돈을 쓰기 전에 이미 예정된 몫도 함께 살펴야 합니다",
 pressure:"지켜야 할 약속이나 맡은 일이 한꺼번에 늘어난다면 여유 시간이 줄어들 수 있어요. 무엇을 끝내야 하고 어디까지 감당할 수 있는지가 중요합니다",
 structure:"이번 달에는 일을 처리하는 순서나 약속의 기준을 구체적으로 정할 필요가 생길 수 있어요. 계획과 실제 필요한 준비가 맞는지 살펴볼 만합니다",
 exploration:"평소에는 관심만 두었던 주제를 직접 알아보고 싶은 마음이 커질 수 있어요. 익숙한 방식과 새로 접하는 방법의 차이를 경험해 볼 만합니다",
 learning_support:"배우고 싶었던 내용이나 다른 사람의 설명에서 막혔던 부분을 이해할 단서를 얻을 수 있어요. 어떤 배움이 실제 생활에 도움이 되는지 알아가는 달입니다"
};
const THEME_END: Record<string,{close:string;tip:string}> = {
 self_direction:{close:"주변에서 원하는 속도에 모두 맞추기보다 스스로 결정할 수 있는 부분을 찾는 것이 이달의 의미예요",tip:"함께 정한 약속과 자신이 직접 결정할 수 있는 일을 구분해 보세요."},
 competing_priorities:{close:"모든 일을 한꺼번에 해결하기보다 지금 선택할 수 있는 일과 기다려야 할 일을 구별하면 부담을 덜 수 있습니다",tip:"겹치는 요청마다 필요한 시간과 결정할 날짜를 확인해 보세요."},
 output:{close:"완벽한 결과만 기다리기보다 이미 완성한 부분을 확인하고 다음에 손볼 부분을 찾는 데 의미가 있어요",tip:"지금 보여줄 수 있는 부분과 더 다듬을 부분을 나누어 보세요."},
 expression:{close:"말을 많이 하는 것보다 전하고 싶은 내용을 상대가 이해할 수 있게 설명하는 과정이 중요합니다",tip:"의견을 전할 때 구체적인 상황과 바라는 점을 함께 설명해 보세요."},
 external_opportunity:{close:"낯선 경험을 모두 이어갈 필요는 없지만 실제로 경험해 본 뒤에도 관심이 남는다면 다음 선택에 참고할 수 있어요",tip:"새 활동을 고려한다면 직접 경험할 수 있는 작은 범위부터 살펴보세요."},
 practical_management:{close:"필요한 돈과 시간을 구체적으로 확인하면 기존 생활을 지키면서 새로운 선택을 검토할 수 있습니다",tip:"새로 지출할 비용은 이미 예정된 생활비와 함께 비교해 보세요."},
 pressure:{close:"맡은 일을 지키는 것과 쉴 시간을 남기는 일이 서로 충돌하지 않도록 계획하는 것이 중요해요",tip:"새 부탁을 받으면 기존 일정과 준비 시간까지 확인한 뒤 답하세요."},
 structure:{close:"정해 둔 순서에 얽매이기보다 실제로 지킬 수 있는 일정으로 바꾸는 경험이 이후에도 도움이 됩니다",tip:"바뀐 일정은 필요한 준비와 마감 순서까지 함께 확인해 보세요."},
 exploration:{close:"새로운 관심을 모두 오래 이어갈 필요는 없어요. 직접 경험한 뒤에도 더 알고 싶은 주제가 무엇인지 발견하는 데 의미가 있습니다",tip:"관심 있는 활동 한 가지를 짧게 경험한 뒤 더 알아보고 싶은 점을 기록하세요."},
 learning_support:{close:"배운 내용을 다시 설명하거나 다른 상황에서도 써볼 수 있다면 이달에 얻은 경험을 오래 활용할 수 있어요",tip:"새로 익힌 방법을 다른 작은 예제에 적용해 보세요."}
};
function generalRelation(signal:MonthlyCompositeSignal|undefined){
 if(!signal)return "익숙한 관계나 생활에서 실제로 달라진 부분이 있는지 살펴보면 좋습니다";
 return signal.kind==="connection"?"함께하는 사람에게서 다른 방법을 듣거나 이미 알고 있던 방식을 다시 활용할 기회가 생길 수 있어요":signal.kind==="tension"?"평소 지켜온 약속과 새롭게 필요한 일이 맞지 않는다면 어느 쪽을 먼저 챙길지 의논할 필요가 있습니다":signal.kind==="adjustment"?"이미 정한 일정이나 역할도 실제 상황에 맞춰 다시 조정해야 할 수 있어요":"같은 불편이 반복된다면 상대의 의도를 단정하기보다 어떤 부분에서 기대가 달랐는지 확인해 보세요";
}
function generalBackground(signal:MonthlyCompositeSignal|undefined,layer:"annual"|"daeun"){
 if(!signal)return layer==="annual"?"한 달의 경험만으로 올해의 계획 전체를 바꿀 필요는 없습니다":"당장 필요한 선택과 앞으로도 지속할 선택을 구분해 보세요";
 const desc=layer==="annual"?ANNUAL_DESCRIPTION:DAEUN_DESCRIPTION;
 if(desc[signal.theme]&&!signal.evidence.some(e=>e.source==="canonical_relation"))return desc[signal.theme];
 const subject=layer==="annual"?"올해 이어온 활동과 이번 달의 선택이":"오래 지켜온 생활 방식과 이번 달의 일정이";
 return signal.kind==="connection"?subject+" 서로 잘 맞는 부분에서는 전에 익힌 방법도 활용할 수 있습니다":signal.kind==="tension"?subject+" 서로 다른 요구를 할 때는 어느 쪽에 시간을 쓸지 구분해야 할 수 있어요":signal.kind==="adjustment"?subject+" 처음 생각한 순서와 다르게 이어질 수 있으니 실제 조건부터 확인해 보세요":subject+" 겹치면서 불편이 반복된다면 같은 부담을 계속 감당할 수 있는지 돌아볼 필요가 있습니다";
}

function withPeriod(sentence: string) {
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

export function buildMonthlyFortuneCopies(
  composite: MonthlyCompositeSignals,
): MonthlyFortuneCopy[] {
  const usedHeadlines = new Set<string>();
  return composite.months.map(({ displayMonth, signals }) => {
    const selected = chooseSignals(signals);
    const core = selected.filter(({ source }) => source === "monthly_core");
    const natal = selected.find(({ source }) => source === "natal_monthly");
    const annual = selected.find(({ source }) => source === "annual_monthly");
    const daeun = selected.find(({ source }) => source === "daeun_monthly");
    const multi = selected.find(({ source }) => source === "annual_daeun_monthly");
    const firstCore = CORE_DESCRIPTION_BY_MONTH_THEME[`${displayMonth}:${core[0]?.theme}`]
      ?? CORE_DESCRIPTION[core[0]?.theme]
      ?? "이번 달에 먼저 다뤄야 할 일의 성격이 비교적 분명하게 드러납니다";
    const secondCore = CORE_DESCRIPTION_BY_MONTH_THEME[`${displayMonth}:${core[1]?.theme}`]
      ?? CORE_DESCRIPTION[core[1]?.theme]
      ?? "동시에 주변 상황과 약속을 함께 고려해야 할 수 있습니다";
    const [firstCoreBridge, secondCoreBridge] = MONTH_CORE_BRIDGES[displayMonth];
    const theme = core[0]?.theme ?? "structure";
    const pair = `${theme}|${core[1]?.theme ?? ""}`;
    const monthScene = pair === MONTH_THEME_PAIR[displayMonth];
    const ending = THEME_END[theme] ?? THEME_END.structure;
    const firstParagraph = (monthScene ? [
      MONTH_LEADS[displayMonth],
      `${firstCoreBridge} ${firstCore}`,
      `${secondCoreBridge} ${secondCore}`,
      backgroundSentence(annual, "annual", displayMonth),
    ] : [
      THEME_LEADS[theme] ?? THEME_LEADS.structure,
      firstCore,
      `동시에 ${secondCore}`,
      generalBackground(annual, "annual"),
    ]).map(withPeriod).join(" ");
    const secondParagraphSentences = [
      monthScene ? relationSentence(natal, displayMonth) : generalRelation(natal),
      monthScene ? backgroundSentence(daeun, "daeun", displayMonth) : generalBackground(daeun, "daeun"),
      multiLayerSentence(multi),
      monthScene ? MONTH_CLOSINGS[displayMonth] : ending.close,
    ].filter((sentence): sentence is string => Boolean(sentence));

    return {
      version: MONTHLY_COPY_VERSION,
      displayMonth,
      headline: buildHeadline(selected, usedHeadlines),
      body: `${firstParagraph}\n\n${secondParagraphSentences.map(withPeriod).join(" ")}`,
      tip: monthScene ? MONTH_TIPS[displayMonth] : ending.tip,
      sourceSignalIds: [...new Set(selected.map(({ id }) => id))],
    };
  });
}
