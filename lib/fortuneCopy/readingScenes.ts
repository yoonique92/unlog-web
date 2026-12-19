// Authoring fragments. The caller supplies a planner-approved scene, never
// profile text. Unknown scenes stay neutral. No event or outcome is inferred.
const tasks: Readonly<Record<string, string>> = {
  study_and_assignments: "과제를 준비할 때",
  preparation_and_learning: "취업 준비를 할 때",
  current_work_and_responsibilities: "맡은 업무를 할 때",
  current_work_and_preparation: "일과 준비를 병행할 때",
  projects_and_existing_work: "프로젝트를 진행할 때",
  household_tasks_and_resources: "집안일을 할 때",
  daily_activities_and_existing_commitments: "일상에서 할 일을 챙길 때",
};

export function taskScene(scene?: string): string {
  return scene && Object.hasOwn(tasks, scene) ? tasks[scene] : "맡은 일을 할 때";
}

// The output and revision permissions are separate. A revision alone does
// not imply creation, and a new use does not imply starting a new project.
export function workExample(create: boolean, revise: boolean, scene?: string): string {
  const subject = scene === "study_and_assignments" ? "발표 자료"
    : scene === "projects_and_existing_work" || scene === "current_work_and_responsibilities" ? "기획안"
    : scene === "household_tasks_and_resources" ? "정리한 내용" : "글";
  const noun = subject + (subject === "발표 자료" ? "를" : "을");
  if (create && revise) return noun + " 완성하거나 표현을 다듬어";
  if (create) return noun + " 완성해";
  if (revise) return noun + " 고치거나 설명을 다듬어";
  return "해 온 일의 결과를";
}

export function sharedExample(scene?:string):string {
  switch (scene) {
    case "shared_household_resources_or_plans": return "함께 쓰는 생활비를";
    case "existing_joint_preparations_or_resources": return "함께 준비할 물품을";
    case "shared_plans_or_resources": return "공동 예산을";
    case "study_and_assignments": return "함께 쓸 준비물을";
    case "projects_and_existing_work":
    case "current_work_and_responsibilities": return "공동 작업에 쓸 물품을";
    case "household_tasks_and_resources": return "함께 쓸 생활용품을";
    default: return "공동 비용이나 물품을";
  }
}
