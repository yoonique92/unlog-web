import type { ClaimCode } from "./judgmentCriteriaTypes";
import type { NarrativePlan, MeaningBinding, ExpressionTask, ScenePermission } from "./narrativePlanTypes";
import type { CopyResult, CopyTrace } from "./copyResultTypes";
import { UNLOG_READING_POLICY } from "../fortuneCopy/readingPolicy";
import { validateFortuneVoice } from "../fortuneCopy/voiceValidation";

const uniq = <T>(xs: readonly T[]) => [...new Set(xs)];
const equalSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(x => b.includes(x)) && uniq(a).length === a.length;
const size = (s: string) => Array.from(s).length;
const policy = UNLOG_READING_POLICY.content.free_yearly;

// Lexical constituents, not ten-god sentences: grammatical composition depends
// on the actual subject bundle, paragraph, path-qualified scope and transition.
const subjectLabels = {
  external_requirements: "맡은 역할과 요구",
  support_path_for_external_requirements: "요구에 대응하는 도움",
  activity_to_resource_path: "활동의 성과와 자원",
  output_consumption: "활동에 드는 시간과 노력",
  resource_commitment_and_capacity: "감당할 자원의 범위",
  shared_resource_allocation: "공동 자원의 배분",
  support_and_peer_basis: "도움과 자신의 활동 기반",
} satisfies Partial<Record<ClaimCode,string>>;
const qualifiers = {
  established_knowledge_support: "이미 익힌 지식이나 경험의 도움",
  selective_knowledge_support: "필요한 지식이나 도움을 골라 활용하는 작용",
  similar_role_independent_share: "비슷한 역할끼리도 각자의 몫을 유지하는 면",
  shared_resource_allocation_perspective: "함께 쓰는 몫의 조율",
  creation_completion_activity: "무언가를 만들고 완성하는 활동",
  expression_improvement_activity: "표현하고 개선하는 활동",
  rooted_support_with_activity_resource_path: "본래 갖춘 기반의 지원",
  support_and_drain_control_context: "본래의 지원과 소모·제약이 함께 있는 여건",
  support_under_control_or_drain_context: "소모나 제약이 있는 원래 여건 속의 지원",
  support_with_control_direction: "지원과 제약이 함께 작용하는 면",
  existing_structure_reconnected: "기존 관계에 올해의 작용이 다시 연결",
  annual_connection_added: "기존에 없던 관계에 올해의 작용이 연결",
  daeun_mediated: "장기 운의 배경을 통한 연결",
  annual_counter_direction: "반대 방향의 작용도 있어 실제 효과는 확정하기 어려움",
} satisfies Partial<Record<ClaimCode,string>>;
const subjects: Partial<Record<ClaimCode,string>> = subjectLabels;
const adjuncts: Partial<Record<ClaimCode,string>> = qualifiers;
const sceneText: Record<string,string> = {
  study_and_assignments:"학업이나 과제", preparation_and_learning:"준비나 공부",
  current_work_and_responsibilities:"현재 맡은 업무", current_work_and_preparation:"현재 일과 준비",
  projects_and_existing_work:"프로젝트나 기존 일", household_tasks_and_resources:"집안일과 생활 자원",
  daily_activities_and_existing_commitments:"일상이나 기존 약속",
  shared_plans_or_resources:"함께하는 계획이나 자원", existing_joint_preparations_or_resources:"공동 준비나 자원",
  shared_household_resources_or_plans:"공동 생활비나 계획",
};

function checkPlan(p: NarrativePlan): string[] {
  const errors: string[] = [];
  const req = (ok: unknown, code: string) => { if (!ok) errors.push(code); };
  req(p.version === "UNLOG_NARRATIVE_PLAN_V1" && p.source.semanticVersion === "UNLOG_SEMANTIC_JUDGMENT_V1" && p.contentKind === "free_yearly", "version");
  req(p.policy.readingVersion === UNLOG_READING_POLICY.version && p.policy.voiceAuthority === UNLOG_READING_POLICY.voiceAuthority && p.policy.voiceContentKind === "yearly_section" && JSON.stringify(p.policy.headlineCharacters) === JSON.stringify(policy.headline) && JSON.stringify(p.policy.bodyCharacters) === JSON.stringify(policy.body) && p.policy.paragraphs === policy.paragraphs && p.policy.expressionOrderIsPriority === false, "policy");
  const m = new Map(p.meanings.map(x=>[x.id,x]));
  const paths = new Map(p.pathLedger.map(x=>[x.id,x]));
  const expressions = new Map(p.expressions.map(x=>[x.id,x]));
  req(m.size === p.meanings.length && paths.size === p.pathLedger.length && expressions.size === p.expressions.length, "duplicate_ids");
  if (p.state === "limited" || p.state === "blocked") {
    req(!p.allowedClaimIds.length && !p.meanings.length && !p.expressions.length && !p.groups.length && !p.scenes.length && !p.titleIntent && !p.body, "restricted_payload");
    return errors;
  }
  req(["single","composite","parallel"].includes(p.state) && p.state===p.source.status && p.allowedClaimIds.length>0 && !!p.titleIntent && !!p.body, "state");
  if (!p.body || !p.titleIntent) return errors;
  req(equalSet(p.allowedClaimIds,p.meanings.flatMap(x=>x.claimIds)), "claim_coverage");
  req(equalSet(p.meanings.map(x=>x.id),p.expressions.flatMap(x=>x.bindingIds)), "expression_coverage");
  req(equalSet(p.expressions.map(x=>x.id),p.body.paragraphs.flatMap(x=>x.expressionIds)), "paragraph_coverage");
  req(p.body.paragraphs.length===2 && p.body.paragraphs[0].role==="annual_flow" && p.body.paragraphs[1].role==="context_change_and_synthesis" && p.body.closingAddsNewMeaning===false && p.titleIntent.newMeaningAllowed===false, "paragraph_policy");
  const units = p.groups.flatMap(g=>g.units.map(u=>({g,u})));
  req(equalSet(p.meanings.map(x=>x.id),units.flatMap(({u})=>[...u.subjectMeaningIds,...u.qualificationMeaningIds,...u.transitionMeaningIds])), "unit_coverage");
  req(equalSet(p.groups.map(g=>g.groupId),p.titleIntent.groups.map(g=>g.groupId)), "title_groups");
  for (const g of p.titleIntent.groups) {
    const source = p.groups.find(x=>x.groupId===g.groupId);
    req(source && equalSet(g.subjectMeaningIds,source.units.flatMap(u=>u.subjectMeaningIds)) && equalSet(g.qualificationMeaningIds,source.units.flatMap(u=>u.qualificationMeaningIds)) && equalSet(g.transitionMeaningIds,source.units.flatMap(u=>u.transitionMeaningIds)), "title_scope");
  }
  for (const e of p.expressions) {
    req(e.bindingIds.length>0 && e.bindingIds.every(id=>m.get(id)?.code===e.code && m.get(id)?.role===e.role), "expression_binding");
    req(e.role==="annual_subject" ? !!subjects[e.code] : !!adjuncts[e.code], "unknown_lexeme");
    req((e.role==="annual_subject"||e.role==="annual_transition")===p.body.paragraphs[0].expressionIds.includes(e.id), "expression_paragraph");
  }
  for (const b of p.meanings) {
    req(b.effect==="not_determined" && b.directPathIds.length>0 && b.directPathIds.every(id=>paths.get(id)?.scopes.includes("direct_annual")), "direct_path");
    req(equalSet(b.claimIds,b.provenance.map(x=>x.claimId)), "provenance");
    req(units.some(({g,u})=>g.groupId===b.groupId&&u.unitId===b.unitId), "meaning_scope");
    req(b.qualifies.every(q=>{const target=m.get(q.meaningId);return target?.role==="annual_subject"&&target.unitId===b.unitId&&q.sharedPathIds.length>0&&equalSet(q.sharedPathIds,b.directPathIds.filter(id=>target.directPathIds.includes(id)));}), "qualification_scope");
  }
  req(p.scenes.every(s=>m.get(s.meaningId)?.role==="annual_subject" && s.mode==="illustrative_only_not_event" && (!s.context || (!!sceneText[s.context.scene]&&(s.context.dimension!=="love"||s.axis==="shared_allocation")))), "scene_scope");
  req(equalSet(p.originLedger.map(o=>o.originId),p.expressions.flatMap(e=>[...e.evidenceMentionOriginIds,...e.contextMentionOriginIds])), "origin_ownership");
  req(p.body.paragraphs[1].closingMeaningIds.every(id=>m.get(id)?.role==="annual_subject"), "closing_scope");
  req(p.connections.every(c=>c.effect==="not_determined" && c.bindings.every(b=>paths.has(b.pathId) && p.groups.some(g=>g.connectionIds.includes(b.connectionId)&&b.unitIds.every(id=>g.units.some(u=>u.unitId===id))))), "connection_scope");
  return uniq(errors);
}

function list(xs: string[]) { return xs.length<=1 ? xs.join("") : xs.slice(0,-1).join(", ")+" 및 "+xs[xs.length-1]; }
function subjectPhrase(codes: ClaimCode[], compact=false): string {
  const has=(c:ClaimCode)=>codes.includes(c);
  const used: ClaimCode[]=[];const parts:string[]=[];
  if(has("external_requirements")&&has("support_path_for_external_requirements")){
    parts.push(compact?"맡은 일과 이를 받치는 도움":"맡은 역할에 대응하는 지식과 도움");used.push("external_requirements","support_path_for_external_requirements");
  }
  if(has("activity_to_resource_path")&&has("output_consumption")&&has("resource_commitment_and_capacity")){
    parts.push(compact?"활동의 성과와 감당할 부담":"활동이 자원과 이어지는 면, 그에 드는 시간·노력과 감당할 자원의 범위");
    used.push("activity_to_resource_path","output_consumption","resource_commitment_and_capacity");
  }
  for(const c of codes) if(!used.includes(c)) parts.push(subjects[c]!);
  return list(parts);
}

type ProseDetail = "standard" | "concise" | "explained";
function renderCopy(p: NarrativePlan, detail:ProseDetail): CopyResult {
  const r: CopyResult={
    version:"UNLOG_COPY_RESULT_V1", source:{narrativeVersion:p.version,semanticVersion:p.source.semanticVersion,year:p.source.year,state:p.state,ranking:p.source.ranking},
    status:"invalid_plan",wordingDetail:detail,title:null,body:null,paragraphs:[],characters:{title:0,body:0},traces:[],appliedScenes:[],omittedScenes:[],integrated:[],omissions:p.omissions,excluded:p.excluded,
    unexpressedMeaningIds:p.meanings.map(m=>m.id),allowedClaimIds:p.allowedClaimIds,prohibitedClaims:p.prohibitedClaims,limitations:p.limitations,unresolved:p.unresolved,
    validation:{readingVersion:UNLOG_READING_POLICY.version,voiceAuthority:UNLOG_READING_POLICY.voiceAuthority,errors:[],voiceIssues:[],qualitativeReview:"required_not_certified"},reasons:[],
  };
  let errors:string[];
  try { errors=checkPlan(p); } catch { errors=["malformed_plan"]; }
  if(errors.length){r.reasons=errors;r.validation.errors=errors;return r;}
  if(p.state==="limited"||p.state==="blocked"){r.status=p.state;r.reasons=["no_authorized_claims",...p.limitations];return r;}
  const byId=new Map(p.meanings.map(m=>[m.id,m]));
  const byExpr=new Map(p.expressions.map(e=>[e.id,e]));
  const relevant=(ids:string[])=>ids.map(id=>byId.get(id)!);
  const units=p.groups.flatMap(g=>g.units.map(u=>({g,u})));
  function trace(text:string,paragraph:0|1|2,role:CopyTrace["role"],es:ExpressionTask[],scenes:ScenePermission[]=[],specific?:MeaningBinding[]): CopyTrace {
    const bindings=specific??relevant(es.flatMap(e=>e.bindingIds));
    const refs=bindings.flatMap(b=>b.provenance);
    const groupIds=uniq(bindings.map(b=>b.groupId)), unitIds=uniq(bindings.map(b=>b.unitId));
    return {text,paragraph,role,expressionIds:es.map(e=>e.id),meaningIds:uniq(bindings.map(b=>b.id)),claimIds:uniq(bindings.flatMap(b=>b.claimIds)),groupIds,unitIds,directPathIds:uniq(bindings.flatMap(b=>b.directPathIds)),directFactIds:uniq(refs.flatMap(x=>x.originalClaimFactIds)),backgroundFactIds:uniq(es.flatMap(e=>e.backgroundFactIds)),relatedMatchFactIds:uniq(es.flatMap(e=>e.relatedMatchFactIds)),counterFactIds:uniq(es.flatMap(e=>e.counterFactIds)),originIds:uniq(refs.flatMap(x=>x.originalClaimOriginIds)),evidenceMentionOwnerOriginIds:paragraph!==0&&role!=="synthesis"?uniq(es.flatMap(e=>e.evidenceMentionOriginIds)):[],contextMentionOwnerOriginIds:paragraph!==0&&role!=="synthesis"?uniq(es.flatMap(e=>e.contextMentionOriginIds)):[],directConnectionIds:[],scenes};
  }
  const allSubjects = p.expressions.filter(e=>e.role==="annual_subject");
  const titleSubjects=relevant(p.titleIntent!.groups.flatMap(g=>g.subjectMeaningIds));
  // Title covers all distinct subject families, without silently prioritizing a group.
  const titleCodes=uniq(titleSubjects.map(b=>b.code));
  const titleParts: string[]=[];
  const has=(code:ClaimCode)=>titleCodes.includes(code);
  const qHas=(code:ClaimCode)=>p.meanings.some(b=>b.code===code);
  const covered=new Set<ClaimCode>();
  if(has("external_requirements")&&has("support_path_for_external_requirements")){
    titleParts.push(qHas("established_knowledge_support")&&!qHas("selective_knowledge_support")?"익힌 지식으로 역할에 대응":qHas("selective_knowledge_support")&&!qHas("established_knowledge_support")?"필요한 도움으로 역할에 대응":"지식과 도움으로 역할에 대응");
    covered.add("external_requirements");covered.add("support_path_for_external_requirements");
  }
  if(has("activity_to_resource_path")&&has("output_consumption")&&has("resource_commitment_and_capacity")){
    titleParts.push(qHas("creation_completion_activity")?"만들어 내는 활동의 성과와 부담":"활동의 성과와 투입 부담");
    covered.add("activity_to_resource_path");covered.add("output_consumption");covered.add("resource_commitment_and_capacity");
  }
  if(has("shared_resource_allocation")){titleParts.push("공동 자원 배분");covered.add("shared_resource_allocation");}
  if(has("support_and_peer_basis")){titleParts.push("도움과 자기 활동 기반");covered.add("support_and_peer_basis");}
  for(const c of titleCodes)if(!covered.has(c))titleParts.push(subjects[c]!);
  // The headline is an all-subject summary; abbreviations are lexical alternatives,
  // not removals of a group. Qualifier wording stays in the body.
  const concise=titleParts.map(x=>({
    "익힌 지식으로 역할에 대응":"익힌 지식과 역할",
    "필요한 도움으로 역할에 대응":"필요한 도움과 역할",
    "지식과 도움으로 역할에 대응":"역할과 도움",
    "만들어 내는 활동의 성과와 부담":"완성 활동의 성과와 부담",
    "활동의 성과와 투입 부담":"활동의 성과와 부담",
    "공동 자원 배분":"공동 자원 배분",
    "도움과 자기 활동 기반":"도움과 자기 기반",
  } as Record<string,string>)[x]??x);
  const titleOptions=[
    titleParts.length===1?"한 해의 흐름으로 읽히는 "+titleParts[0]:"한 해에 함께 나타날 수 있는 "+titleParts.join(", "),
    "올해 함께 읽히는 "+concise.join(", "),
    "한 해의 흐름: "+concise.join(", "),
    "한 해 동안 함께 나타날 수 있는 "+titleParts.join(", "),
  ];
  if(has("external_requirements")&&has("support_path_for_external_requirements")&&has("activity_to_resource_path")&&has("output_consumption")&&has("resource_commitment_and_capacity")&&!has("support_and_peer_basis")){
    const support=qHas("established_knowledge_support")&&!qHas("selective_knowledge_support")?"익힌 지식으로 역할을 뒷받침":qHas("selective_knowledge_support")&&!qHas("established_knowledge_support")?"필요한 도움으로 역할을 뒷받침":"도움으로 역할을 뒷받침";
    const activity=qHas("creation_completion_activity")?"완성 활동의 성과·부담":"활동의 성과·부담";
    titleOptions.unshift(support+"하고 "+activity+(has("shared_resource_allocation")?"과 공동 몫도 읽히는 해":"도 함께 읽히는 해"));
    if(has("shared_resource_allocation"))titleOptions.splice(1,0,(qHas("established_knowledge_support")&&!qHas("selective_knowledge_support")?"익힌 지식으로 역할에 대응":qHas("selective_knowledge_support")&&!qHas("established_knowledge_support")?"도움을 골라 역할에 대응":"도움으로 역할에 대응")+"하고 "+activity+"과 공동 몫이 읽히는 해");
    if(has("shared_resource_allocation"))titleOptions.splice(2,0,(qHas("established_knowledge_support")&&!qHas("selective_knowledge_support")?"익힌 지식과 역할":qHas("selective_knowledge_support")&&!qHas("established_knowledge_support")?"필요한 도움과 역할":"도움과 역할")+", "+activity+"과 공동 몫이 읽히는 해");
  }
  // Author alternatives before rendering, never slice or pad text.
  r.title=titleOptions.find(t=>size(t)>=policy.headline[0]&&size(t)<=policy.headline[1])??titleOptions[0];
  const titleQualifierBindings=p.meanings.filter(b=>
    (b.code==="established_knowledge_support"&&r.title!.includes("익힌 지식")&&!qHas("selective_knowledge_support"))||
    (b.code==="selective_knowledge_support"&&(r.title!.includes("필요한 도움")||r.title!.includes("도움을 골라"))&&!qHas("established_knowledge_support"))||
    (b.code==="creation_completion_activity"&&(r.title!.includes("완성 활동")||r.title!.includes("만들어 내는 활동"))));
  r.traces.push(trace(r.title,0,"title_summary",p.expressions.filter(e=>e.bindingIds.some(id=>[...titleSubjects,...titleQualifierBindings].some(b=>b.id===id))),[],[...titleSubjects,...titleQualifierBindings]));

  // Group expressions only when the same actual scope supports the constituents.
  // Shared wording retains every binding, but is never interpreted as one merged path.
  const exprScope=(e:ExpressionTask)=>uniq(relevant(e.bindingIds).map(m=>m.unitId)).sort().join("\u0000");
  const subjectBuckets=new Map<string,ExpressionTask[]>();
  for(const id of p.body!.paragraphs[0].expressionIds){
    const e=byExpr.get(id)!;if(e.role!=="annual_subject")continue;
    const key=exprScope(e);const bucket=subjectBuckets.get(key)??[];bucket.push(e);subjectBuckets.set(key,bucket);
  }
  const transitions=p.body!.paragraphs[0].expressionIds.map(id=>byExpr.get(id)!).filter(e=>e.role==="annual_transition");
  const label=(bs:MeaningBinding[])=>{
    const scopes=uniq(bs.flatMap(b=>b.qualifies.map(q=>byId.get(q.meaningId)!.code)));
    const out:string[]=[];
    if(scopes.some(c=>c==="external_requirements"||c==="support_path_for_external_requirements"))out.push("역할과 지원");
    if(scopes.some(c=>c==="activity_to_resource_path"||c==="output_consumption"||c==="resource_commitment_and_capacity"))out.push("활동");
    if(scopes.includes("shared_resource_allocation"))out.push("공동 몫");
    if(scopes.includes("support_and_peer_basis"))out.push("자기 활동 기반");
    return out.length?list(out):"해당 작용";
  };
  function scoped(es:ExpressionTask[]){
    const bs=relevant(es.flatMap(e=>e.bindingIds));
    const target=label(bs);
    const scopeIds=uniq(bs.map(b=>b.unitId));
    const familyUnits=units.filter(({u})=>u.subjectMeaningIds.some(id=>bs.some(b=>b.qualifies.some(q=>byId.get(q.meaningId)?.code===byId.get(id)?.code))));
    return (scopeIds.length<familyUnits.length?"일부 ":"")+target;
  }
  // Compose each subject bucket with actual same-path pairs. Different
  // buckets stay additive, never receive an inferred causal connector.
  let index=0;
  const consumedTransitions=new Set<string>();
  const allAnnualSubjectIds=uniq(allSubjects.flatMap(e=>e.bindingIds));
  const oldAll=transitions.length===1&&transitions[0].code==="existing_structure_reconnected"&&equalSet(uniq(relevant(transitions[0].bindingIds).flatMap(b=>b.qualifies.map(q=>q.meaningId))),allAnnualSubjectIds);
  const pairConnected=p.groups.length===1&&p.groups[0].units.length===2&&p.connections.some(c=>c.bindings.some(b=>p.groups[0].units.every(u=>b.unitIds.includes(u.unitId))));
  const fullActivity=has("activity_to_resource_path")&&has("output_consumption")&&has("resource_commitment_and_capacity");
  const allSubjectCodes=allSubjects.map(e=>e.code);
  // Directly related requirements and resource activity with the same
  // existing-structure transition can share one sentence. Still no causal
  // assertion between the two or implicit merging of other groups.
  const combined=oldAll&&pairConnected&&fullActivity&&has("external_requirements")&&has("support_path_for_external_requirements")&&allSubjectCodes.every(c=>["external_requirements","support_path_for_external_requirements","activity_to_resource_path","output_consumption","resource_commitment_and_capacity","shared_resource_allocation"].includes(c));
  if(combined){
    const resourceUnit=units.find(({u})=>u.subjectMeaningIds.some(id=>byId.get(id)?.code==="activity_to_resource_path"));
    const pair=resourceUnit?.u.perspectives.samePathPairs.some(x=>[byId.get(x.opportunityMeaningId)?.code,byId.get(x.burdenMeaningId)?.code].includes("activity_to_resource_path"));
    const sentence=p.source.year+"년에는 역할에 쓰는 지식·도움과 활동·자원의 기존 관계가 다시 이어질 수 있고"+(pair?", 그에 드는 ":", 별도로 ")+"시간·노력과 감당할 몫"+(has("shared_resource_allocation")?", 공동 자원 배분":"")+"도 읽혀요.";
    r.traces.push(trace(sentence,1,"annual_flow",[...allSubjects,...transitions]));
    consumedTransitions.add(transitions[0].id);
  }
  for(const es of combined?[]:subjectBuckets.values()){
    const bs=relevant(es.flatMap(e=>e.bindingIds)), codes=es.map(e=>e.code);
    const includes=(code:ClaimCode)=>codes.includes(code);
    const prefix=index===0?p.source.year+"년에는 ":p.state==="parallel"?"별개로 ":"또 ";
    const many=uniq(bs.map(b=>b.unitId)).length>1;
    const parts:string[]=[];const used=new Set<ClaimCode>();
    if(includes("external_requirements")&&includes("support_path_for_external_requirements")){
      parts.push("맡은 역할에 지식이나 도움을 쓸 여지");used.add("external_requirements");used.add("support_path_for_external_requirements");
    }
    if(includes("activity_to_resource_path")&&includes("output_consumption")&&includes("resource_commitment_and_capacity")){
      parts.push("활동과 자원 연결, 시간·노력과 감당할 몫");used.add("activity_to_resource_path");used.add("output_consumption");used.add("resource_commitment_and_capacity");
    }
    if(includes("shared_resource_allocation")){parts.push("공동 자원의 배분");used.add("shared_resource_allocation");}
    if(includes("support_and_peer_basis")){parts.push("도움과 자신의 활동 기반");used.add("support_and_peer_basis");}
    for(const c of codes)if(!used.has(c))parts.push(subjects[c]!);
    const attached=transitions.filter(e=>!consumedTransitions.has(e.id)&&equalSet(uniq(relevant(e.bindingIds).flatMap(b=>b.qualifies.map(q=>q.meaningId))),uniq(bs.map(b=>b.id))));
    attached.forEach(e=>consumedTransitions.add(e.id));
    const old=attached.some(e=>e.code==="existing_structure_reconnected"), fresh=attached.some(e=>e.code==="annual_connection_added");
    let sentence:string;
    const subject=(detail==="explained"&&includes("activity_to_resource_path")&&includes("output_consumption")&&includes("resource_commitment_and_capacity"))?["활동의 결과와 자원이 이어질 여지, 이에 투입되는 시간과 노력, 실제 감당할 수 있는 자원의 범위",...(includes("shared_resource_allocation")?["공동 자원의 배분"]:[])].join(", "):parts.join(", ");
    if(old&&fresh)sentence=prefix+subject+"에서 기존 관계와 새 연결이 각각 읽혀요.";
    else if(old&&includes("activity_to_resource_path")&&includes("output_consumption")&&includes("resource_commitment_and_capacity")&&codes.every(c=>["activity_to_resource_path","output_consumption","resource_commitment_and_capacity","shared_resource_allocation"].includes(c))){
      const sharing=includes("shared_resource_allocation");
      sentence=prefix+(detail==="explained"?"해온 활동의 결과가 자원과 이어지는 관계가 기존 구조에 다시 연결될 수 있고, 그 활동에 쓰는 시간과 노력, 실제 감당할 수 있는 자원의 범위"+(sharing?", 함께 쓰는 자원의 배분":"")+"도 함께 읽힙니다.":detail==="concise"?"활동과 자원의 기존 관계가 다시 이어지며 시간·노력, 감당할 몫"+(sharing?", 공동 배분":"")+"도 걸립니다.":"활동과 자원의 기존 관계가 다시 이어지고 시간·노력, 감당할 몫"+(sharing?", 공동 자원 배분":"")+"도 읽힙니다.");
    }
    else if(fresh&&codes.length===2&&includes("external_requirements")&&includes("support_path_for_external_requirements"))sentence=prefix+(detail==="concise"?"지식과 도움으로 역할에 대응하는 새 연결이 읽혀요.":"지식과 도움으로 역할에 대응하는 새 연결이 읽혀요.");
    else if(old&&codes.length===2&&includes("external_requirements")&&includes("support_path_for_external_requirements"))sentence=prefix+(detail==="explained"?"맡은 역할이나 외부에서 요구하는 일에 지식과 도움으로 대응하는 관계가 본래 있던 구조에 다시 이어질 수 있어요.":"지식과 도움으로 역할에 대응하는 기존 관계가 다시 이어질 수 있어요.");
    else if(old)sentence=prefix+subject+"의 기존 구조가 다시 이어질 수 있어요.";
    else if(fresh)sentence=prefix+subject+"에 새 연간 연결이 읽혀요.";
    else if(includes("external_requirements")&&includes("support_path_for_external_requirements")&&codes.length===2)sentence=prefix+"맡은 역할에 지식이나 도움을 쓸 여지가 "+(many?"각각 ":"")+"있어요.";
    else if(includes("activity_to_resource_path")&&includes("output_consumption")&&includes("resource_commitment_and_capacity")&&codes.every(c=>["activity_to_resource_path","output_consumption","resource_commitment_and_capacity","shared_resource_allocation"].includes(c))){
      const ids=bs.map(b=>b.id);
      const paired=units.filter(({u})=>u.subjectMeaningIds.some(id=>ids.includes(id))).every(({u})=>u.perspectives.samePathPairs.some(pair=>ids.includes(pair.opportunityMeaningId)&&ids.includes(pair.burdenMeaningId)));
      sentence=prefix+(detail==="explained"?"활동의 결과가 자원과 연결될 여지":"활동이 자원과 이어질 여지")+(paired?"와 그에 드는 ":"와 별도로 ")+(detail==="explained"?"시간과 노력, 감당할 수 있는 자원의 범위":"시간·노력, 감당할 몫")+(includes("shared_resource_allocation")?", 공동 자원 배분":"")+"도 "+(many?"각각 ":"")+"읽힙니다.";
    } else sentence=prefix+subject+"도 "+(many?"각각 ":"")+"함께 읽힙니다.";
    const created=trace(sentence,1,"annual_flow",[...es,...attached]);
    r.traces.push(created);
    index++;
  }
  for(const e of transitions.filter(e=>!consumedTransitions.has(e.id))){
    const all=equalSet(uniq(relevant(e.bindingIds).flatMap(b=>b.qualifies.map(q=>q.meaningId))),uniq(allSubjects.flatMap(x=>x.bindingIds)));
    const target=all?(p.state==="parallel"?"각 관계":"이 관계"):scoped([e]);
    const text=e.code==="existing_structure_reconnected"?(all?(p.state==="parallel"?"각각 기존 구조에 다시 이어질 수 있어요.":"기존 구조에 다시 연결되는 관계들이에요."):target+"는 기존 구조에 다시 이어질 수 있어요."):target+"에 새로운 연간 연결이 읽힙니다.";
    r.traces.push(trace(text,1,"annual_flow",[e]));
  }
  const detailBuckets=new Map<string,ExpressionTask[]>();
  const counters:ExpressionTask[]=[];
  for(const id of p.body!.paragraphs[1].expressionIds){
    const e=byExpr.get(id)!;
    if(e.code==="annual_counter_direction"){counters.push(e);continue;}
    const key=exprScope(e)+"|"+uniq(relevant(e.bindingIds).flatMap(b=>b.qualifies.map(q=>byId.get(q.meaningId)!.code))).sort().join("|");
    const bucket=detailBuckets.get(key)??[];bucket.push(e);detailBuckets.set(key,bucket);
  }
  const usedAxes=new Set<string>();
  const usedSceneKeys=new Set<string>();
  for(const es of detailBuckets.values()){
    const bindings=relevant(es.flatMap(e=>e.bindingIds));
    const target=scoped(es);
    const coversAll=equalSet(uniq(bindings.flatMap(b=>b.qualifies.map(q=>q.meaningId))),allAnnualSubjectIds);
    const shortTarget=coversAll?"이 관계":target==="역할과 지원"?"역할":target;
    const eligible=uniq(bindings.flatMap(b=>b.qualifies.map(q=>q.meaningId)));
    const scene=p.scenes.find(s=>eligible.includes(s.meaningId)&&s.context&&p.body!.paragraphs[1].sceneMeaningIds.includes(s.meaningId)&&!usedAxes.has(s.axis)&&!usedSceneKeys.has(s.context.scene));
    const prefix=scene?.context?sceneText[scene.context.scene]+"에서는 ":"";
    if(scene?.context){usedAxes.add(scene.axis);usedSceneKeys.add(scene.context.scene);}
    const codes=es.map(e=>e.code), has=(c:ClaimCode)=>codes.includes(c);
    const parts:{join:string;end:string}[]=[]; const used=new Set<ClaimCode>();
    const add=(cs:ClaimCode[],join:string,end:string,short?:[string,string],full?:[string,string])=>{cs.forEach(c=>used.add(c));const choice=detail==="concise"?short:detail==="explained"?full:undefined;parts.push(choice?{join:choice[0],end:choice[1]}:{join,end});};
    if(has("support_under_control_or_drain_context")&&has("selective_knowledge_support")){
      add(["support_under_control_or_drain_context","selective_knowledge_support"],"본래 소모·제약 속에서 도움을 골라 쓸 여지가 있고","본래 소모·제약 속에서 필요한 도움을 골라 쓸 수 있어요.",["소모·제약 속 필요한 도움을 골라 쓰고","소모·제약 속 필요한 도움을 골라 쓸 여지가 있어요."],["본래 시간과 자원을 소모하거나 제약받는 여건에서 필요한 지식이나 도움을 골라 쓸 여지가 있고","본래 시간과 자원을 소모하거나 제약받는 여건 속에서 필요한 지식이나 도움을 골라 쓸 여지가 있어요."]);
    }else if(has("support_under_control_or_drain_context"))add(["support_under_control_or_drain_context"],"소모·제약 속 지원이 있고","본래 소모·제약 속에서도 지원을 받을 여지가 있어요.");
    if(has("support_and_drain_control_context"))add(["support_and_drain_control_context"],"본래 지원과 소모·제약이 공존하고","본래 지원과 소모·제약이 공존하는 여건이에요.",["본래 지원과 소모·제약이 공존하고","본래 지원과 소모·제약이 공존해요."]);
    if(has("rooted_support_with_activity_resource_path"))add(["rooted_support_with_activity_resource_path"],"본래 기반이 받쳐 주며","본래 갖춘 기반이 받쳐 줄 수 있어요.",["본래 기반이 받쳐 주며","본래 기반의 지원이 읽혀요."]);
    if(has("established_knowledge_support"))add(["established_knowledge_support"],has("support_with_control_direction")?"익힌 지식이 도움을 주지만":"익힌 지식이 도움을 주고","익힌 지식이 도움이 될 수 있어요.",["익힌 지식을 활용하되","익힌 지식이 도움 될 수 있어요."]);
    if(has("selective_knowledge_support")&&!used.has("selective_knowledge_support"))add(["selective_knowledge_support"],"필요한 지식이나 도움을 골라 쓸 여지가 있고","필요한 지식이나 도움을 골라 쓰는 면이 읽혀요.",["필요한 도움을 골라 쓰고","필요한 도움을 골라 쓸 여지가 있어요."]);
    if(has("support_with_control_direction"))add(["support_with_control_direction"],"지원에도 제약 방향이 있고","지원에도 제약 방향이 있어요.",["지원에도 제약 방향이 있고","지원에도 제약 방향이 있습니다."]);
    if(has("creation_completion_activity")&&has("expression_improvement_activity"))add(["creation_completion_activity","expression_improvement_activity"],"만들고 완성하거나 표현·개선하는 활동이 해당하고","만들고 완성하는 일과 표현·개선하는 일이 읽혀요.");
    else if(has("creation_completion_activity"))add(["creation_completion_activity"],"만들고 완성하는 활동이 해당하고","만들고 완성하는 활동이 해당해요.");
    else if(has("expression_improvement_activity"))add(["expression_improvement_activity"],"표현하고 개선하는 활동이 해당하고","표현·개선 활동에 해당해요.",["표현·개선 활동과 관련되고","표현·개선 활동에 해당해요."],["생각을 표현하거나 기존 결과를 개선하는 활동에 해당하고","자신의 생각을 표현하거나 기존 결과를 개선하는 활동에 해당해요."]);
    if(has("shared_resource_allocation_perspective")&&has("similar_role_independent_share"))add(["shared_resource_allocation_perspective","similar_role_independent_share"],"공동 배분과 비슷한 역할 간 각자 몫이 걸리고","공동 배분과 비슷한 역할 간 각자의 몫이 함께 걸려요.",["공동 배분과 비슷한 역할 간 각자 몫이 걸리고","공동 배분과 비슷한 역할 간 각자의 몫이 걸려요."]);
    else if(has("shared_resource_allocation_perspective"))add(["shared_resource_allocation_perspective"],"배분을 조율하고","공동의 몫을 조율하는 면이에요.");
    else if(has("similar_role_independent_share"))add(["similar_role_independent_share"],"비슷한 역할 간 각자의 몫도 걸리고","비슷한 역할 간 각자의 몫도 걸립니다.");
    if(has("daeun_mediated"))add(["daeun_mediated"],"장기 운이 매개하고","장기 운도 매개합니다.",["장기 운이 매개하고","장기 운이 매개합니다."],["장기 운의 배경이 이 관계에 이어지고","장기 운의 배경을 통해 이 관계가 연결되는 모습입니다."]);
    for(const c of codes)if(!used.has(c))add([c],adjuncts[c]+"이 있고",adjuncts[c]+"도 읽힐 수 있어요.");
    const text=prefix+(detail==="concise"?shortTarget+(coversAll?"는 ":"은 "):target+" 쪽은 ")+parts.map((part,i)=>i===parts.length-1?part.end:part.join).join(", ");
    r.traces.push(trace(text,2,"qualification",es,scene?[scene]:[]));
  }
  // Counter-direction is an actual qualified meaning, not a generic disclaimer.
  for(const e of counters){
    const target=scoped([e]);
    const relevantUnits=uniq(relevant(e.bindingIds).map(b=>b.unitId));
    const directPairs=p.connections.flatMap(c=>c.bindings.filter(b=>b.unitIds.every(id=>relevantUnits.includes(id))));
    const all=equalSet(uniq(relevant(e.bindingIds).flatMap(b=>b.qualifies.map(q=>q.meaningId))),uniq(allSubjects.flatMap(x=>x.bindingIds)));
    const scope=all?(p.state==="parallel"?"각 관계":"이 관계"):target;
    const tension=directPairs.length?"과 일부 연결의 제약이":"도";
    const counterText=detail==="explained"?scope+"에는 서로 반대되는 방향"+tension+" 있어 어느 작용이 실제로 얼마나 나타날지는 단정할 수 없어요.":detail==="concise"?scope+"에는 반대 방향"+tension+" 있어 효과는 미정이에요.":scope+"에는 반대 방향"+tension+" 있어 효과는 단정하기 어려워요.";
    const counterTrace=trace(counterText,2,"qualification",[e]);
    counterTrace.directConnectionIds=uniq(directPairs.map(b=>b.connectionId));
    r.traces.push(counterTrace);
  }
  if(!counters.length){
    const closing=relevant(p.body!.paragraphs[1].closingMeaningIds);
    if(closing.length)r.traces.push(trace("올해의 "+subjectPhrase(uniq(closing.map(m=>m.code)),true)+"은 실제 결과가 정해진 것은 아니에요.",2,"synthesis",allSubjects.filter(e=>e.bindingIds.some(id=>closing.some(m=>m.id===id))),[],closing));
  }
  r.paragraphs=[1,2].map(n=>r.traces.filter(t=>t.paragraph===n).map(t=>t.text).join(" "));
  r.body=r.paragraphs.join("\n\n");r.characters={title:size(r.title),body:size(r.body)};
  r.appliedScenes=r.traces.flatMap(t=>t.scenes);
  r.omittedScenes=p.scenes.filter(s=>!r.appliedScenes.some(x=>x.meaningId===s.meaningId)).map(scene=>({scene,reason:!scene.context?"no_contextual_scene":usedAxes.has(scene.axis)||usedSceneKeys.has(scene.context.scene)?"duplicate_axis_or_scene":"not_used_at_qualification_scope"}));
  const delivered=r.traces.filter(t=>t.role==="annual_flow"||t.role==="qualification");
  const actualMeaningIds=uniq(delivered.flatMap(t=>t.meaningIds));
  r.unexpressedMeaningIds=p.meanings.filter(m=>!actualMeaningIds.includes(m.id)).map(m=>m.id);
  r.integrated=delivered.filter(t=>t.expressionIds.length>1 || t.meaningIds.length>t.expressionIds.length).map(t=>({expressionIds:t.expressionIds,meaningIds:t.meaningIds,scope:"shared_wording_only"}));
  for(const t of delivered.filter(t=>t.text.includes("그에 드는")))if(p.groups.some(g=>g.units.some(u=>u.perspectives.samePathPairs.some(pair=>t.meaningIds.includes(pair.opportunityMeaningId)&&t.meaningIds.includes(pair.burdenMeaningId)))))r.integrated.push({expressionIds:t.expressionIds,meaningIds:t.meaningIds,scope:"same_path_perspectives"});
  const validate=(ok:boolean,code:string)=>{if(!ok)r.validation.errors.push(code);};
  validate(r.characters.title>=policy.headline[0]&&r.characters.title<=policy.headline[1],"headline_length");
  validate(r.characters.body>=policy.body[0]&&r.characters.body<=policy.body[1],"body_length");
  validate(r.paragraphs.length===policy.paragraphs&&r.paragraphs.every(x=>x.length>0),"paragraph_count");
  validate(equalSet(delivered.flatMap(t=>t.expressionIds),p.expressions.map(e=>e.id))&&!r.unexpressedMeaningIds.length,"mandatory_meaning_coverage");
  validate(equalSet(uniq(delivered.flatMap(t=>t.claimIds)),p.allowedClaimIds),"authorized_claim_coverage");
  validate(equalSet(delivered.flatMap(t=>[...t.evidenceMentionOwnerOriginIds,...t.contextMentionOwnerOriginIds]),p.originLedger.map(o=>o.originId)),"origin_ownership");
  validate(p.titleIntent!.groups.every(g=>g.subjectMeaningIds.every(id=>r.traces[0].meaningIds.includes(id)&&actualMeaningIds.includes(id))),"title_body_scope");
  validate(uniq(r.appliedScenes.map(s=>s.context?.scene)).length===r.appliedScenes.length,"duplicate_scene");
  r.validation.voiceIssues=[...validateFortuneVoice(r.title,{contentKind:"yearly_section"}),...validateFortuneVoice(r.body,{contentKind:"yearly_section",checkParagraphTone:true,checkAbstractLanguage:true})];
  r.status=r.validation.errors.length||r.validation.voiceIssues.length?"needs_review":"generated";
  r.reasons=[...r.validation.errors,...r.validation.voiceIssues.map(v=>v.code)];
  return r;
}

/** Alternate authored levels of detail preserve the exact same expression and
 * scope ownership. Selection is purely a publication-length/voice check.
 * If no alternative passes, return the most suitable complete realization
 * with its actual diagnostics, not a truncated or padded string. */
export function generateYearlyCopy(p:NarrativePlan):CopyResult {
  const standard=renderCopy(p,"standard");
  if(standard.status!=="needs_review")return standard;
  const candidate=renderCopy(p,standard.characters.body>policy.body[1]?"concise":"explained");
  if(candidate.status==="generated")return candidate;
  // Retain the standard version for failed non-length or mixed failures
  // unless the complete alternative is closer to the approved length.
  const distance=(r:CopyResult)=>Math.max(0,policy.body[0]-r.characters.body,r.characters.body-policy.body[1]);
  return candidate.status==="needs_review"&&distance(candidate)<distance(standard)&&candidate.validation.voiceIssues.length<=standard.validation.voiceIssues.length?candidate:standard;
}
