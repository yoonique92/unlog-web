import type { YearlyActivityPhase, YearlyCalculationSnapshot, YearlyInterpretationSignal } from "./types";
import type { CareerSituationKey, LoveSituationKey } from "../yearlyReadingContext";
import { TEN_GOD_OVERALL_RULES } from "./interpretationRules/overall";

// Free preview copy only. These phrases summarize existing canonical signals,
// not a new strength, useful-element, auspiciousness or timing calculation.
const THEMES: Record<string, { focus: string; opening: string; caution: string; family: string }> = {
  self_direction: { focus: "스스로 결정하는 일", opening: "내 선택의 기준을 분명히 하며", caution: "혼자 결정하는 일과 함께 상의할 일은 구분하는 편이 좋아요.", family: "peer" },
  competition: { focus: "사람들과의 역할 조율", opening: "주변과의 역할을 다시 맞추며", caution: "다른 사람의 속도에 맞추느라 내 몫까지 늘리지 않도록 살펴보세요.", family: "peer" },
  creation: { focus: "능력과 경험을 결과로 옮기는 일", opening: "쌓아온 능력을 직접 펼치며", caution: "새 활동에 몰두하더라도 오래 지속할 여유는 남겨두면 좋아요.", family: "output" },
  expression: { focus: "생각을 표현하고 방식을 바꾸는 일", opening: "익숙한 방식을 새롭게 바라보며", caution: "좋은 생각도 주변의 상황과 맞아야 힘을 얻을 수 있어요.", family: "output" },
  opportunity: { focus: "새로운 제안과 외부 활동", opening: "새롭게 들어오는 기회를 살피며", caution: "기회가 많아 보여도 감당할 수 있는 조건인지 살피는 게 중요해요.", family: "wealth" },
  stewardship: { focus: "쌓아온 경험과 생활 기반", opening: "쌓아온 경험과 기반을 살피며", caution: "새로운 선택과 기존 생활의 균형을 잃지 않는 것이 중요해요.", family: "wealth" },
  pressure: { focus: "늘어나는 역할과 책임", opening: "내가 맡은 책임을 돌아보며", caution: "해야 할 일이 겹칠 때 무리해서 모두 떠안지 않도록 주의해요.", family: "officer" },
  structure: { focus: "일과 생활의 질서를 잡는 일", opening: "생활의 중심과 역할을 정리하며", caution: "정해진 기준에만 매이지 않도록 내게 필요한 여유도 생각해보세요.", family: "officer" },
  exploration: { focus: "새로운 관점과 배움", opening: "익숙한 생각 밖의 가능성을 살피며", caution: "새로운 관심사가 많아져도 실제로 이어갈 수 있는지 살펴보세요.", family: "resource" },
  learning: { focus: "경험에서 배우고 내실을 쌓는 일", opening: "배움과 경험을 내 것으로 만들며", caution: "준비만 오래 이어지지 않도록 현실적인 조건도 함께 생각해보세요.", family: "resource" },
};
const PHASES: Record<YearlyActivityPhase, { ending: string; sentence: string }> = {
  emerging: { ending: "새로운 가능성을 찾아볼 때예요", sentence: "처음 접하는 경험에서 앞으로의 방향을 발견할 여지가 있어요." },
  expanding: { ending: "선택의 폭을 넓혀갈 수 있어요", sentence: "활동 범위가 넓어지며 생각에 머물던 계획을 시험해볼 여지가 있어요." },
  peaking: { ending: "중요한 일에 힘을 모으는 시기예요", sentence: "경험을 쌓아온 일에서 집중력과 역량을 드러낼 여지가 커질 수 있어요." },
  stabilizing: { ending: "오래 이어갈 기반을 다지는 시기예요", sentence: "이미 자리 잡은 일이나 관계를 꾸준히 이어가는 데 의미가 있어요." },
  contracting: { ending: "감당할 수 있는 몫을 돌아볼 때예요", sentence: "새 일을 더하기보다 지금의 역할과 부담을 살펴볼 필요가 있는 흐름이에요." },
  resetting: { ending: "앞으로의 방향을 새롭게 고를 때예요", sentence: "지금까지의 방식 중 무엇을 남기고 바꿀지 생각이 깊어질 수 있어요." },
};
const NATAL_FOCUS: Record<string, string> = { peer: "내 기준과 주변 사람", output: "표현과 결과물", wealth: "현실적인 조건과 생활 기반", officer: "책임과 역할", resource: "배움과 준비" };
const LOVE: Record<LoveSituationKey,string> = {
  new_connection: "새로운 만남에서는 서로에게 편안한 속도를",
  prefer_single: "혼자 지내는 일상에서는 나만의 여유를",
  interested_person: "마음이 가는 사람과는 서로의 관심과 속도를",
  dating: "연애 중에는 서로의 시간과 기대를",
  engaged: "결혼을 준비한다면 함께 그리는 생활의 방향을",
  married: "결혼 생활에서는 함께 지킬 일상의 균형을",
  fresh_start: "이별 후 새출발에서는 마음을 정리할 시간을",
};
const CAREER: Record<CareerSituationKey,string> = {
  student: "공부에서는 관심 있는 분야와 배움의 방향을",
  job_seeking: "취업 준비에서는 내게 맞는 일의 조건을",
  employed: "직장 생활에서는 역할과 일의 방향을",
  career_transition: "이직·퇴사를 고민한다면 다음 선택의 현실성을",
  freelance_self_employed: "프리랜서·자영업에서는 지속할 수 있는 활동을",
  homemaker: "가정에서는 생활과 나만의 활동 사이 균형을",
  retired: "은퇴 후에는 새롭게 시간을 쓰고 싶은 일을",
};
const DEFAULT = { focus: "내게 맞는 선택", opening: "지금의 생활을 차분히 살피며", caution: "결정을 서두르기보다 현실적인 조건을 함께 살피는 편이 좋아요.", family: "" };
function themeFor(signal: YearlyInterpretationSignal | undefined) {
  return (signal && THEMES[signal.theme]) || DEFAULT;
}

export function buildYearlyFreePreviewCopy(
  snapshot: YearlyCalculationSnapshot,
  signals: readonly YearlyInterpretationSignal[],
  love: LoveSituationKey,
  career: CareerSituationKey,
  birthTimeUnknown: boolean,
) {
  const stem = signals.find(s => s.id.startsWith("annual-stem-"));
  const branch = signals.find(s => s.id.startsWith("annual-branch-"));
  const stage = signals.find(s => s.activityPhase && s.id.startsWith("annual-stage-"));
  const annualCaution = signals.find(s => s.id.startsWith("annual-") && s.kind === "caution");
  const daeun = signals.find(s => s.id.startsWith("daeun-") && s.kind === "caution")
    ?? signals.find(s => s.id.startsWith("daeun-stem-"))
    ?? signals.find(s => s.id.startsWith("daeun-branch-"));
  const first = themeFor(stem ?? branch);
  const second = themeFor(branch);
  const phase = PHASES[stage?.activityPhase ?? "emerging"];
  const counts = new Map<string,number>();
  for (const t of snapshot.natal.tenGods) {
    if ((birthTimeUnknown && t.pillar === "hour") || (t.pillar === "day" && t.target === "stem")) continue;
    const rule = TEN_GOD_OVERALL_RULES[t.name as keyof typeof TEN_GOD_OVERALL_RULES];
    const family = rule && THEMES[rule.theme]?.family;
    if (family) counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  const ranked = [...counts].sort((a,b) => b[1]-a[1] || Number(b[0]===first.family)-Number(a[0]===first.family) || a[0].localeCompare(b[0]));
  const natalFocus = NATAL_FOCUS[ranked[0]?.[0] ?? ""] ?? "나에게 맞는 생활 방식";
  const main = branch && first.focus !== second.focus
    ? `올해는 ${first.focus}에 눈길이 가고, ${second.focus}도 중요한 주제가 될 수 있어요.`
    : `올해는 ${first.focus}에 마음이 모이면서 기존에 중요하게 여겼던 기준을 다시 돌아볼 수 있어요.`;
  const natal = `평소 성향에서도 ${natalFocus}에 무게를 두는 면이 엿보여요.`;
  const situation = `${CAREER[career]}, ${LOVE[love]} 눈여겨볼 만해요.`;
  const cautionSignal = annualCaution && THEMES[annualCaution.theme] ? annualCaution : daeun?.kind === "caution" ? daeun : annualCaution ?? daeun ?? stem ?? branch;
  const cautionTheme = themeFor(cautionSignal);
  const caution = cautionSignal?.kind === "caution" && !THEMES[cautionSignal.theme]
    ? "새 흐름 속에서도 부담이 커지는 부분은 가볍게 넘기지 않는 편이 좋아요."
    : cautionTheme.caution;
  const transitionOpenings: Record<string,string> = {
    stewardship: "쌓아온 경험으로 다음 일을 살피며",
    opportunity: "새로운 일의 기회를 살피며",
    creation: "쌓아온 능력을 다음 일에 연결하며",
    exploration: "다음 일에 필요한 배움을 찾으며",
  };
  const relevantTransition = career === "career_transition" && (stage?.activityPhase === "expanding" || stage?.activityPhase === "resetting" || stage?.activityPhase === "emerging");
  const opening = relevantTransition ? transitionOpenings[(stem ?? branch)?.theme ?? ""] ?? first.opening : first.opening;
  const headline = `${opening} ${phase.ending}`;
  const body = `${main} ${natal} ${phase.sentence}\n\n${situation} ${caution}`;
  const sourceSignalIds = [...new Set([stem?.id,branch?.id,stage?.id,cautionSignal?.id].filter((id): id is string => Boolean(id)))];
  return { headline, body, sourceSignalIds };
}
