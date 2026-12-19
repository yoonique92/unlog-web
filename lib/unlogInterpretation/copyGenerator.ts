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
  study_and_assignments:"공부나 과제", preparation_and_learning:"준비나 공부",
  current_work_and_responsibilities:"맡은 업무", current_work_and_preparation:"일과 준비",
  projects_and_existing_work:"프로젝트나 기존 일", household_tasks_and_resources:"집안일과 생활 자원",
  daily_activities_and_existing_commitments:"일상이나 기존 약속",
  shared_plans_or_resources:"함께하는 계획이나 자원", existing_joint_preparations_or_resources:"공동 준비나 자원",
  shared_household_resources_or_plans:"생활비나 공동 계획",
};

function checkPlan(p: NarrativePlan): string[] {
  const errors: string[] = checkAnnualRolePlan(p);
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

type ProseDetail = "standard" | "concise" | "explained";
function renderCopy(p: NarrativePlan, detail:ProseDetail, sceneBudget=Infinity, preferSharedScene=false): CopyResult {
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
  const allSubjects=p.body!.paragraphs[0].expressionIds.map(id=>byExpr.get(id)!).filter(e=>e.role==="annual_subject");
  const titleSubjects=relevant(p.titleIntent!.groups.flatMap(g=>g.subjectMeaningIds));
  const hasCode=(es:ExpressionTask[],code:ClaimCode)=>es.some(e=>e.code===code);
  const targetIds=(es:ExpressionTask[])=>uniq(relevant(es.flatMap(e=>e.bindingIds)).flatMap(b=>b.qualifies.map(q=>q.meaningId)));
  const unitIds=(es:ExpressionTask[])=>uniq(relevant(es.flatMap(e=>e.bindingIds)).map(b=>b.unitId));
  const keyOf=(ids:string[])=>[...ids].sort().join("|");
  const same=(a:string[],b:string[])=>equalSet(a,b);
  const codesOf=(ids:string[])=>uniq(relevant(ids).map(b=>b.code));
  const isRole=(c:ClaimCode)=>c==="external_requirements"||c==="support_path_for_external_requirements";
  const isActivity=(c:ClaimCode)=>c==="activity_to_resource_path"||c==="output_consumption"||c==="resource_commitment_and_capacity";
  const families=(codes:ClaimCode[])=>({role:codes.some(isRole),activity:codes.some(isActivity),share:codes.includes("shared_resource_allocation"),peer:codes.includes("support_and_peer_basis")});
  const allIds=allSubjects.flatMap(e=>e.bindingIds);
  const allFamilies=families(titleSubjects.map(b=>b.code));
  const qualifierTasks=p.body!.paragraphs[1].expressionIds.map(id=>byExpr.get(id)!);
  const onlyFlavor=(code:ClaimCode,other:ClaimCode)=>p.meanings.some(b=>b.code===code)&&!p.meanings.some(b=>b.code===other);
  const selective=onlyFlavor("selective_knowledge_support","established_knowledge_support");
  const established=onlyFlavor("established_knowledge_support","selective_knowledge_support");
  const creating=p.meanings.some(b=>b.code==="creation_completion_activity");
  // Title is a synthesis of titleIntent's subjects, not a list of findings.
  // Different independent families receive complementary, not causal clauses.
  let headline:string;
  if(allFamilies.role&&allFamilies.activity){
    headline=established?(allFamilies.share?"익힌 지식을 쓰고 해온 일에 들일 힘과 나눌 자원이 함께 있는 해":"익힌 지식과 해온 일에 들일 힘이 함께 드러날 수 있는 해"):
      creating?(selective?"도움을 골라 쓰며 만들어 완성하는 일에 쓸 자원도 함께 있는 해":"맡은 일의 도움과 만들고 다듬는 일에 들일 힘이 함께 있는 해"):
      "필요한 도움을 골라 쓰며 해온 일에 들일 힘도 함께 드러나는 해";
    if(!selective&&!established&&!creating)headline="맡은 일에 도움을 쓰며 해온 일의 쓰임과 부담도 함께 드러나는 해";
  }else if(allFamilies.role&&allFamilies.peer){
    headline=allFamilies.share?"맡은 일에 쓸 도움과 스스로 해나갈 기반, 나눌 자원이 있는 해":established?"익힌 지식으로 맡은 일에 대응하며 자신의 기반도 드러나는 해":
      "맡은 일에 도움을 쓰며 스스로 해나갈 기반도 드러날 수 있는 해";
  }else if(allFamilies.role){
    headline=established?"이미 익힌 지식이 맡은 일을 감당하는 데 도움이 될 수 있는 해":
      selective?"맡은 일을 감당하기 위해 필요한 도움을 골라 쓸 여지가 있는 해":
      "외부에서 요구하는 일에 지식과 도움을 활용할 여지가 있는 해";
  }else if(allFamilies.activity){
    headline=allFamilies.share?
      (creating?"만들고 완성하는 일에 들일 힘과 함께 쓸 자원이 걸리는 해":"해온 일의 쓰임과 부담, 함께 쓸 자원을 나누는 일이 겹치는 해"):
      (creating?"직접 만들고 완성하는 일에 시간과 노력이 함께 들어가는 한 해":"해온 일이 결과로 이어질 여지와 그에 들이는 부담이 함께 있는 해");
  }else if(allFamilies.peer){
    headline=allFamilies.share?"도움을 활용해 스스로 해나갈 기반과 함께 나눌 몫이 드러나는 해":"도움을 활용하며 스스로 해나갈 기반이 드러날 수 있는 한 해";
  }else{
    headline="함께 사용하는 자원을 어떻게 나눌지에 관한 흐름이 나타나는 해";
  }
  const completeRole=!allFamilies.role||titleSubjects.some(b=>b.code==="external_requirements")&&titleSubjects.some(b=>b.code==="support_path_for_external_requirements");
  const completeActivity=!allFamilies.activity||["activity_to_resource_path","output_consumption","resource_commitment_and_capacity"].every(c=>titleSubjects.some(b=>b.code===c));
  if(!completeRole||!completeActivity){
    const present=uniq(titleSubjects.map(b=>b.code));
    // A partial family does not authorize its other members. Keep the
    // literal authorized subject in a conditional summary; length/voice
    // validation still applies.
    headline="올해에는 "+present.map(c=>subjects[c]!).join(", ")+"의 흐름이 나타날 수 있는 해";
  }
  r.title=headline;
  const titleFlavor=p.meanings.filter(b=>
    (established&&b.code==="established_knowledge_support"&&headline.includes("익힌 지식"))||
    (selective&&b.code==="selective_knowledge_support"&&headline.includes("골라"))||
    (creating&&b.code==="creation_completion_activity"&&headline.includes("완성")));
  r.traces.push(trace(headline,0,"title_summary",p.expressions.filter(e=>e.bindingIds.some(id=>[...titleSubjects,...titleFlavor].some(b=>b.id===id))),[],[...titleSubjects,...titleFlavor]));

  // A grammatical episode is scoped by its actual member units. The plan's
  // repeated wording does not create a causal link between different units.
  const episodes=new Map<string,ExpressionTask[]>();
  for(const e of allSubjects){
    const k=keyOf(unitIds([e]));episodes.set(k,[...(episodes.get(k)??[]),e]);
  }
  const transitions=p.body!.paragraphs[0].expressionIds.map(id=>byExpr.get(id)!).filter(e=>e.role==="annual_transition");
  const used=new Set<string>(),usedAxes=new Set<string>(),usedSceneKeys=new Set<string>();
  const short=detail==="concise",full=detail==="explained";
  const available=(es:ExpressionTask[])=>es.filter(e=>!used.has(e.id));
  const consume=(es:ExpressionTask[])=>es.forEach(e=>used.add(e.id));
  const sceneFor=(ids:string[],axes:string[])=>{
    if(usedAxes.size>=sceneBudget)return undefined;
    if(preferSharedScene&&!axes.includes("shared_allocation")&&!usedAxes.has("shared_allocation")&&p.scenes.some(s=>s.axis==="shared_allocation"&&s.context))return undefined;
    const s=p.scenes.find(s=>ids.includes(s.meaningId)&&s.context&&p.body!.paragraphs[1].sceneMeaningIds.includes(s.meaningId)&&axes.includes(s.axis)&&!usedAxes.has(s.axis)&&!usedSceneKeys.has(s.context.scene));
    if(s?.context){usedAxes.add(s.axis);usedSceneKeys.add(s.context.scene);}
    return s;
  };
  function scope(es:ExpressionTask[]):string{
    const ids=targetIds(es),f=families(codesOf(ids)),us=unitIds(es);
    const partial=allSubjects.filter(e=>e.bindingIds.some(id=>ids.includes(id))).some(e=>unitIds([e]).some(id=>!us.includes(id)));
    let target=f.role&&f.peer?"맡은 일과 자신의 일":f.role&&f.activity?"맡은 일과 활동":f.role?"맡은 일":f.activity?"해온 일":f.peer?"자신의 일":f.share?"자원 배분":"해당 일";
    if(f.share&&(f.role||f.activity||f.peer)&&!target.endsWith("자원 배분"))target+="과 자원 배분";
    if(f.share&&f.peer&&!f.role&&!f.activity)target="자신의 일과 자원 배분";
    return (partial?"일부 ":"")+target;
  }
  const counters=qualifierTasks.filter(e=>e.code==="annual_counter_direction");
  const globalOld=transitions.find(e=>e.code==="existing_structure_reconnected"&&same(targetIds([e]),allIds));
  const globalFresh=transitions.find(e=>e.code==="annual_connection_added"&&same(targetIds([e]),allIds));
  const globalTransition=globalOld??globalFresh;
  const pairTrace:CopyTrace[]=[];
  const p1:{text:string;es:ExpressionTask[];scenes:ScenePermission[];paired:boolean}[]=[];
  const contextualShares:{text:string;es:ExpressionTask[];scenes:ScenePermission[]}[]=[];
  let first=true;
  let previousUnits:string[]=[];
  // Each sentence realizes a subject episode with only its actual direct
  // qualification. Different scopes share wording, never a new causal link.
  const mixedTemporal=transitions.length===2&&transitions.some(e=>e.code==="existing_structure_reconnected")&&transitions.some(e=>e.code==="annual_connection_added")&&!allFamilies.activity&&same(transitions.flatMap(e=>targetIds([e])),allIds);
  // When a shared subject crosses an existing/new boundary, form the two
  // temporal episodes first. This preserves the distinct underlying scopes
  // instead of repeating the whole subject and then explaining the boundary.
  if(mixedTemporal){
    const sentences:string[]=[],included:ExpressionTask[]=[],scenes:ScenePermission[]=[];
    for(const e of transitions){
      const ids=targetIds([e]),f=families(codesOf(ids)),old=e.code==="existing_structure_reconnected";
      const qs=available(qualifierTasks).filter(q=>["established_knowledge_support","selective_knowledge_support","support_with_control_direction","daeun_mediated"].includes(q.code)&&targetIds([q]).every(id=>ids.includes(id)));
      const supportFamily=(c:ClaimCode)=>isRole(c)||c==="support_and_peer_basis";
      const allSupport=ids.filter(id=>supportFamily(byId.get(id)!.code));
      const learned=qs.find(q=>q.code==="established_knowledge_support"&&same(targetIds([q]),allSupport));
      const selective=qs.find(q=>q.code==="selective_knowledge_support"&&same(targetIds([q]),allSupport));
      const control=qs.find(q=>q.code==="support_with_control_direction"&&same(targetIds([q]),allSupport));
      const long=qs.find(q=>q.code==="daeun_mediated"&&same(targetIds([q]),allSupport));
      const support=learned&&selective?"익힌 지식과 필요한 도움을 골라 쓸":learned?"익힌 지식을 쓸":selective?"필요한 도움을 골라 쓸":"지식과 도움을 쓸";
      const parts:string[]=[];
      const scene=sceneFor(ids,f.role?["requirements","learning_and_support"]:f.peer?["independent_activity_with_support"]:["shared_allocation"]);
      const ctx=scene?.context?sceneText[scene.context.scene]:"";
      if(scene)scenes.push(scene);
      if(f.role&&f.peer)parts.push((ctx?ctx+" 등":"맡은 일")+"과 자신의 일에 "+support+" 여지, 스스로 해나갈 기반");
      else if(f.role)parts.push((ctx?ctx+" 등":"맡은 일")+"에 "+support+" 여지");
      else if(f.peer)parts.push("스스로 해나갈 기반과 "+support+" 여지");
      if(f.share)parts.push("함께 쓸 자원을 나눌 일");
      const text=(sentences.length?"한편 ":p.source.year+"년에는 ")+(long?"대운 속에서 ":"")+parts.join(" 그리고 ")+(parts[parts.length-1]?.endsWith("여지")?"가 ":"이 ")+(old?"다시 이어질 수 있어요":"새로 나타날 수 있습니다")+(control?(short?". 도움에도 한계가 있어요.":". 다만 도움의 범위는 제한될 수 있어요."):".");
      sentences.push(text);
      const selected=[learned,selective,control,long].filter((q):q is ExpressionTask=>!!q);
      consume(selected);included.push(...selected);
    }
    p1.push({text:sentences.join(" "),es:[...allSubjects,...transitions,...included],scenes,paired:false});
    consume(transitions);
  }
  for(const es of mixedTemporal?[]:episodes.values()){
    const ids=es.flatMap(e=>e.bindingIds),f=families(es.map(e=>e.code)),us=unitIds(es);
    const attached=available(transitions).filter(e=>e!==globalTransition&&same(targetIds([e]),ids));
    consume(attached);
    const old=!!globalOld||attached.some(e=>e.code==="existing_structure_reconnected");
    const fresh=!!globalFresh||attached.some(e=>e.code==="annual_connection_added");
    const eligible=(code:ClaimCode,family:(c:ClaimCode)=>boolean)=>available(qualifierTasks).find(e=>e.code===code&&same(unitIds([e]),us)&&targetIds([e]).every(id=>ids.includes(id)&&family(byId.get(id)!.code)));
    const incl:ExpressionTask[]=[];const pick=(c:ClaimCode,family:(c:ClaimCode)=>boolean)=>{const e=eligible(c,family);if(e){incl.push(e);used.add(e.id);}return !!e;};
    
    const shareFamily=(c:ClaimCode)=>c==="shared_resource_allocation";
    const roleSelect=f.role&&pick("selective_knowledge_support",isRole),roleLearn=f.role&&pick("established_knowledge_support",isRole);
    const roleControl=f.role&&available(qualifierTasks).some(e=>e.code==="support_with_control_direction"&&same(unitIds([e]),us)&&targetIds([e]).every(id=>ids.includes(id)&&isRole(byId.get(id)!.code))&&
      !available(qualifierTasks).some(x=>["support_under_control_or_drain_context","daeun_mediated"].includes(x.code)&&same(targetIds([x]),targetIds([e]))))
      &&pick("support_with_control_direction",isRole);
    const peerSelect=f.peer&&pick("selective_knowledge_support",c=>c==="support_and_peer_basis"),peerLearn=f.peer&&pick("established_knowledge_support",c=>c==="support_and_peer_basis");
    const create=f.activity&&pick("creation_completion_activity",isActivity),improve=f.activity&&pick("expression_improvement_activity",isActivity);
    const rooted=f.activity&&pick("rooted_support_with_activity_resource_path",isActivity);
    const shared=f.share&&pick("shared_resource_allocation_perspective",shareFamily),separate=f.share&&pick("similar_role_independent_share",shareFamily);
    const shareLong=f.share&&pick("daeun_mediated",shareFamily);
    const shareEs=es.filter(e=>e.code==="shared_resource_allocation");
    const shareQuals=incl.filter(e=>targetIds([e]).length&&targetIds([e]).every(id=>shareEs.some(s=>s.bindingIds.includes(id))));
    const deferShare=f.activity&&f.share&&shareEs.length>0&&shareQuals.length>0;
    const support=(sel:boolean,learn:boolean)=>sel&&learn?"익힌 지식과 필요한 도움을 골라":sel?(short?"필요한 도움을 골라":"필요한 지식과 도움을 골라"):learn?(short?"익힌 지식을":"익힌 지식이나 경험을"):"지식과 도움을";
    const scene=f.role?sceneFor(ids,["requirements","learning_and_support"]):f.activity?sceneFor(ids,["activity_and_output","time_and_effort","resource_commitment"]):f.share?sceneFor(ids,["shared_allocation"]):sceneFor(ids,["independent_activity_with_support"]);
    const context=scene?.context?sceneText[scene.context.scene]:"";
    const fullRole=hasCode(es,"external_requirements")&&hasCode(es,"support_path_for_external_requirements");
    const fullActivity=hasCode(es,"activity_to_resource_path")&&hasCode(es,"output_consumption")&&hasCode(es,"resource_commitment_and_capacity");
    const paired=fullActivity&&us.every(id=>units.find(({u})=>u.unitId===id)?.u.perspectives.samePathPairs.some(pair=>ids.includes(pair.opportunityMeaningId)&&ids.includes(pair.burdenMeaningId)&&byId.get(pair.opportunityMeaningId)?.code==="activity_to_resource_path"));
    const bits:string[]=[];
    if(f.role&&fullRole)bits.push((context?context+" 등":"맡은 일")+"에 "+support(roleSelect,roleLearn)+" "+(old?"다시 ":"")+(fresh?"새로 ":"")+(roleControl?(short?"쓸 수 있지만 도움에도 한계가 있어요":"쓸 여지는 있지만 도움의 범위도 제한될 수 있어요"):full?"활용할 여지가 있습니다":"쓸 수 있어요"));
    if(f.activity&&fullActivity){
      const action=create&&improve?(short?"만들고 완성하거나 표현하고 다듬는 일":"만들어 완성하거나 표현하고 개선하는 일"):create?"만들어 완성하는 일":improve?(full?"자신의 생각을 표현하거나 기존 결과를 개선하는 일":short?"표현하고 개선하는 일":"생각을 표현하고 개선하는 일"):full?"그동안 해온 일의 결과":"해온 일";
      const subject=(rooted?(full?"원래 갖춘 기반을 활용해 ":"기존 기반의 도움으로 "):"")+(context&&!f.role?context+"에서 ":"")+action;
      bits.push(full?
        subject+"이 "+(old?"다시 ":"")+(fresh?"새로 ":"")+"자원으로 이어질 여지가 있어요. "+(paired?"다만 그 일을 해나가면서 ":"별도로 ")+"들이는 시간과 노력뿐 아니라 실제 감당할 수 있는 자원의 범위도 함께 걸립니다":
        subject+"이 "+(old?"다시 ":"")+(fresh?"새로 ":"")+"자원으로 이어질 수 "+(paired?"있지만 들일 ":"있고, 별도로 ")+(short?"시간과 노력, 감당할 범위도 걸려요":"시간과 노력, 감당할 범위도 따릅니다"));
    }
    if(f.share){
      const shareScene=deferShare?sceneFor(shareEs.flatMap(e=>e.bindingIds),["shared_allocation"]):undefined;
      const shareContext=shareScene?.context?sceneText[shareScene.context.scene]:"";
      const sharing=shareContext?shareContext+"에 쓰는 자원":context&&!f.role&&!f.activity?context+"에 쓰는 자원":"함께 쓸 자원";
      const shareText=(shareLong?"대운 속에서 ":"")+sharing+"을 "+(old?"다시 ":"")+(fresh?"새로 ":"")+(shared?"나누고 조율할 일":"나눌 일")+(separate?"도 있고, 비슷한 일을 해도 각자의 몫이 남을 수 있어요":"도 있어요");
      if(deferShare)contextualShares.push({text:shareText+".",es:[...shareEs,...shareQuals],scenes:shareScene?[shareScene]:[]});
      else bits.push(shareText);
    }
    if(f.peer)bits.push(support(peerSelect,peerLearn)+" 쓰며 스스로 해나갈 기반도 "+(old?"다시 ":"")+(fresh?"새로 ":"")+"드러날 수 있어요");
    if((f.role&&!fullRole)||(f.activity&&!fullActivity)){
      bits.length=0;for(const e of es)bits.push(subjects[e.code]+"도 나타날 수 있어요");
    }
    const directWithPrevious=p.connections.some(c=>c.bindings.some(b=>b.unitIds.some(id=>previousUnits.includes(id))&&b.unitIds.some(id=>us.includes(id))));
    const prefix=first?p.source.year+"년에는 ":directWithPrevious?"또 ":"한편 ";
    first=false;previousUnits=us;
    p1.push({text:prefix+bits.join(". ")+".",es:[...es.filter(e=>!deferShare||!shareEs.includes(e)),...attached,...incl.filter(e=>!deferShare||!shareQuals.includes(e))],scenes:scene?[scene]:[],paired});
  }
  // Shared annual transitions may cover several families: use one scope
  // summary only when it cannot be carried by the episode's predicate.
  if(globalTransition)consume([globalTransition]);
  const remainingTransitions=available(transitions);
  if(remainingTransitions.length===2&&remainingTransitions.some(e=>e.code==="existing_structure_reconnected")&&remainingTransitions.some(e=>e.code==="annual_connection_added")){
    const old=remainingTransitions.find(e=>e.code==="existing_structure_reconnected")!,fresh=remainingTransitions.find(e=>e.code==="annual_connection_added")!;
    const a=scope([old]),b=scope([fresh]);
    p1.push({text:a===b?a+"에서는 기존 관계가 이어지는 면과 올해 새로 맞물리는 면이 각각 있습니다.":a+"에는 기존 관계가 다시 이어지고, "+b+"에는 새 연결이 생길 수 있어요.",es:[old,fresh],scenes:[],paired:false});
  }else for(const e of remainingTransitions){
    const target=scope([e]),old=e.code==="existing_structure_reconnected";
    p1.push({text:target+(old?"에는 기존 관계가 다시 이어져요.":"에는 이전에 없던 연결이 생길 여지가 있어요."),es:[e],scenes:[],paired:false});
  }
  if(globalTransition||(!mixedTemporal&&p1.length===2&&p.connections.some(c=>c.bindings.some(b=>b.unitIds.every(id=>p1.some(row=>unitIds(row.es).includes(id)))&&p1.every(row=>b.unitIds.some(id=>unitIds(row.es).includes(id))))))){
    const t=trace(p1.map(row=>row.text).join(" "),1,"annual_flow",[...p1.flatMap(row=>row.es),...(globalTransition?[globalTransition]:[])],p1.flatMap(row=>row.scenes));
    if(p1.length===2)t.directConnectionIds=uniq(p.connections.flatMap(c=>c.bindings.filter(b=>p1.every(row=>b.unitIds.some(id=>unitIds(row.es).includes(id)))&&b.unitIds.every(id=>t.unitIds.includes(id))).map(b=>b.connectionId)));
    r.traces.push(t);if(p1.some(row=>row.paired))pairTrace.push(t);
  }else for(const row of p1){
    const t=trace(row.text,1,"annual_flow",row.es,row.scenes);r.traces.push(t);if(row.paired)pairTrace.push(t);
  }

  // Remaining clauses explain conditions/partial scopes. Scope grouping is
  // based on the actual targets, with a shared subject only for exact matches.
  const detailBuckets=new Map<string,ExpressionTask[]>();
  for(const e of available(qualifierTasks).filter(e=>e.code!=="annual_counter_direction")){
    const k=keyOf(targetIds([e]));detailBuckets.set(k,[...(detailBuckets.get(k)??[]),e]);
  }
  const p2:{text:string;es:ExpressionTask[];scenes:ScenePermission[]}[]=[];
  {
    const pending=available(qualifierTasks);
    const creation=pending.find(e=>e.code==="creation_completion_activity"),improvement=pending.find(e=>e.code==="expression_improvement_activity");
    if(creation&&improvement&&targetIds([creation]).every(id=>!targetIds([improvement]).includes(id))&&unitIds([creation]).every(id=>!unitIds([improvement]).includes(id))){
      const distinct=[creation,improvement];
      p2.push({text:"해온 일 가운데 일부는 만들고 완성하는 일, 다른 일부는 생각을 표현하고 개선하는 일과 관련돼요.",es:distinct,scenes:[]});
      for(const e of distinct){const key=keyOf(targetIds([e]));const rest=(detailBuckets.get(key)??[]).filter(x=>x.id!==e.id);if(rest.length)detailBuckets.set(key,rest);else detailBuckets.delete(key);}
    }
  }

  for(const es of detailBuckets.values()){
    const ids=targetIds(es),f=families(codesOf(ids)),has=(c:ClaimCode)=>hasCode(es,c);
    const all=same(ids,allIds),target=scope(es);
    const prior=[...r.traces.map(t=>t.text),...p2.map(t=>t.text)].flatMap(t=>t.split(/(?<=[.!?])\s+/u)).filter(t=>/[.!?]$/u.test(t)).slice(-2);
    const favorFormal=prior.length===2&&prior.every(t=>/(?:해요|돼요|있어요|없어요)[.!?]$/u.test(t));
    const favorFriendly=prior.length===2&&prior.every(t=>/니다[.!?]$/u.test(t));
    const under=has("support_under_control_or_drain_context"),mixed=has("support_and_drain_control_context"),rooted=has("rooted_support_with_activity_resource_path");
    const select=has("selective_knowledge_support"),learned=has("established_knowledge_support"),control=has("support_with_control_direction");
    const create=has("creation_completion_activity"),improve=has("expression_improvement_activity"),share=has("shared_resource_allocation_perspective"),separate=has("similar_role_independent_share"),long=has("daeun_mediated");
    const scene=sceneFor(ids,share||separate?["shared_allocation"]:create||improve?["activity_and_output","time_and_effort"]:select||learned?["requirements","learning_and_support","independent_activity_with_support"]:[]);
    const context=scene?.context?sceneText[scene.context.scene]:"";
    const onlyShare=f.share&&!f.role&&!f.activity&&!f.peer&&same(ids,allSubjects.filter(e=>e.code==="shared_resource_allocation").flatMap(e=>e.bindingIds));
    const condition=under?(full?"본래 힘을 쓰거나 제약을 받는 여건에서도 ":"본래 부담이나 제약 속에서도 "):mixed?"본래 도움을 받아도 힘을 쓰거나 제한받는 가운데 ":rooted?"원래 갖춘 기반으로 ":"";
    const longPrefix=long?"대운에서 ":"";
    const clauses:string[]=[];
    const sameTransition=transitions.find(e=>e!==globalTransition&&same(targetIds([e]),ids));
    const parentTransition=transitions.find(e=>e!==globalTransition&&ids.every(id=>targetIds([e]).includes(id)));
    const prefix=all?"":(share&&!select&&!learned&&!control&&!create&&!improve&&f.share&&!f.role&&!f.activity&&!f.peer&&same(ids,allSubjects.filter(e=>e.code==="shared_resource_allocation").flatMap(e=>e.bindingIds)))?"":sameTransition?(sameTransition.code==="annual_connection_added"?"새로 맞물리는 일에는 ":"이어지는 일에는 "):
      parentTransition&&unitIds(es).length<unitIds([parentTransition]).length?(short?(parentTransition.code==="annual_connection_added"?"새로 이어지는 ":"기존의 "):(parentTransition.code==="annual_connection_added"?"새로 맞물리는 ":"다시 이어지는 "))+target+"에는 ":target+"에는 ";
    if(under||mixed||rooted){
      if(!(select||learned||control||create||improve||share||separate)){
        clauses.push(under?(favorFormal?"본래 부담이나 제약 속에서도 도움을 쓸 여지가 있습니다":"본래 부담이나 제약 속에서도 도움을 쓸 여지가 있어요"):mixed?(favorFormal?"본래 힘을 얻고 쓰거나 제한받는 면이 함께 있습니다":"본래 힘을 얻고 쓰거나 제한받는 면이 함께 있어요"):(favorFormal?"원래 갖춘 기반이 하는 일을 받쳐 줄 수 있습니다":"원래 갖춘 기반이 하는 일을 받쳐 줄 수 있어요"));
      }
    }
    if(select||learned||control){
      const k=select&&learned?"익힌 지식과 필요한 도움을 골라 쓸 여지":select?(full?"필요한 지식이나 도움을 골라 활용할 여지":"필요한 도움을 골라 쓸 여지"):learned?(full?"이미 익힌 지식이나 경험을 활용할 여지":"익힌 지식을 쓸 여지"):(full?"외부의 요구에 대응하는 데 지식과 도움을 활용할 여지":"도움을 쓸 여지");
      clauses.push(condition+longPrefix+(context?context+"에 ":"")+(control&&!select&&!learned&&!under&&!mixed&&!rooted&&!long?(favorFriendly?"도움을 쓰는 범위에도 한계가 있어요":"도움을 쓰는 범위에도 한계가 있습니다"):k+(control?(favorFormal?"가 있지만 그 범위에는 제한이 따를 수 있습니다":"가 있지만 그 범위는 제한될 수 있어요"):(favorFriendly?"가 있어요":"가 있습니다"))));
    }
    if(create||improve)clauses.push((!(select||learned||control)?condition+longPrefix:"")+(context?context+"에서 ":"")+(create&&improve?"만들어 완성하거나 표현하고 개선하는 일":create?"만들어 완성하는 일":"생각을 표현하고 개선하는 일")+(favorFriendly?"과도 관련돼요":"과도 연관됩니다"));
    if(share||separate)clauses.push((!(select||learned||control||create||improve)?condition+longPrefix:"")+(share?(context?context+"에 쓰는 자원":onlyShare?(short?"그 몫":"함께 쓸 자원"):"함께 쓸 자원")+"을 조율할 일":"")+(separate?(share?"도 있고, ":"")+(favorFormal?"비슷한 일에도 각자의 몫이 남을 수 있습니다":"비슷한 일에도 각자의 몫이 남을 수 있어요"):favorFriendly?"도 걸려요":"도 걸립니다"));
    if(long&&!(select||learned||control||create||improve||share||separate))clauses.push(full?"몇 년간 이어진 대운의 배경도 이 관계에 닿아 있어요":favorFriendly?"대운도 관여해요":"대운도 관여합니다");
    p2.push({text:prefix+clauses.join(". ")+".",es,scenes:scene?[scene]:[]});
  }
  for(const row of p2)r.traces.push(trace(row.text,2,"qualification",row.es,row.scenes));
  for(const row of contextualShares)r.traces.push(trace(row.text,2,"annual_flow",row.es,row.scenes));
  const closing=relevant(p.body!.paragraphs[1].closingMeaningIds);
  const f=families(closing.map(b=>b.code));
  const theme=f.role&&f.activity?(f.share?(established?"지식의 쓰임과 일의 부담, 나눌 몫":creating?"도움과 만드는 일의 부담, 나눌 몫":"도움과 일의 부담, 나눌 몫"):"도움의 쓰임과 일의 부담"):f.role&&f.peer?"맡은 일에 쓸 도움과 스스로 해나갈 기반":f.role?(full?"외부에서 맡겨진 일을 감당하는 데 활용할 지식과 도움":"맡은 일에 쓸 지식과 도움"):f.activity&&f.share?"일에 들이는 힘과 나눌 자원":f.activity?(full?"해온 일을 자원과 연결할 여지와 실제 감당할 부담":"해온 일의 쓰임과 감당할 부담"):f.peer?"도움과 스스로 해나갈 기반":"함께 쓸 자원의 배분";
  for(const e of counters){
    const us=unitIds([e]),all=same(targetIds([e]),allIds);
    const direct=p.connections.flatMap(c=>c.bindings.filter(b=>b.unitIds.every(id=>us.includes(id))));
    const cf=families(codesOf(targetIds([e])));
    const subject=all?"":scope([e])+"에는 ";
    const uncertain=cf.role&&!cf.activity&&!cf.peer?"도움을 얼마나 쓸지":cf.activity&&!cf.role?(direct.length?"일과 자원의 연결 정도":"일이 자원으로 이어질 정도"):cf.role&&cf.activity?(direct.length?"도움과 활동의 연결 정도":"도움과 활동이 얼마나 드러날지"):cf.peer?"도움과 기반이 얼마나 이어질지":"자원 배분의 실제 모습";
    const text=subject+"맞서는 힘도 있어 "+(short&&direct.length?"연결 정도":uncertain)+((short&&direct.length)||!uncertain.endsWith("모습")?"는 ":"은 ")+(closing.length?"단정하기 어렵지만,":"단정하기 어려워요.");
    const t=trace(text,2,"qualification",[e]);
    t.directConnectionIds=uniq(direct.map(b=>b.connectionId));r.traces.push(t);
  }
  if(closing.length){
    const sentences=r.traces.filter(t=>t.paragraph!==0).flatMap(t=>t.text.split(/(?<=[.!?])\s+/u)).filter(t=>/[.!?]$/u.test(t));
    const lastTwo=sentences.slice(-2);
    const friendly=lastTwo.length===2&&lastTwo.every(t=>/니다[.!?]$/u.test(t));
    const text=(counters.length?"":"올해는 ")+theme+(theme.endsWith("몫")||theme.endsWith("배분")||theme.endsWith("자원")||theme.endsWith("도움")||theme.endsWith("부담")||theme.endsWith("기반")?"이 ":"가 ")+(p.state==="parallel"?"각각":"함께")+(short?(friendly?" 드러날 수 있어요.":" 드러날 수 있습니다."):(friendly?" 드러날 수 있는 해예요.":" 드러날 수 있는 해입니다."));
    r.traces.push(trace(text,2,"synthesis",allSubjects.filter(e=>e.bindingIds.some(id=>closing.some(m=>m.id===id))),[],closing));
  }
  r.paragraphs=[1,2].map(n=>r.traces.filter(t=>t.paragraph===n).map(t=>t.text).join(" "));
  r.body=r.paragraphs.join("\n\n");r.characters={title:size(r.title),body:size(r.body)};
  r.appliedScenes=r.traces.flatMap(t=>t.scenes);
  r.omittedScenes=p.scenes.filter(s=>!r.appliedScenes.some(x=>x.meaningId===s.meaningId)).map(scene=>({scene,reason:!scene.context?"no_contextual_scene":usedAxes.has(scene.axis)||usedSceneKeys.has(scene.context.scene)?"duplicate_axis_or_scene":usedAxes.size>=sceneBudget?"publication_budget":"not_used_at_qualification_scope"}));
  const delivered=r.traces.filter(t=>t.role==="annual_flow"||t.role==="qualification");
  const actualMeaningIds=uniq(delivered.flatMap(t=>t.meaningIds));
  r.unexpressedMeaningIds=p.meanings.filter(m=>!actualMeaningIds.includes(m.id)).map(m=>m.id);
  r.integrated=delivered.filter(t=>t.expressionIds.length>1 || t.meaningIds.length>t.expressionIds.length).map(t=>({expressionIds:t.expressionIds,meaningIds:t.meaningIds,scope:"shared_wording_only"}));
  for(const t of pairTrace)for(const {u} of units)for(const pair of u.perspectives.samePathPairs){
    if(!t.meaningIds.includes(pair.opportunityMeaningId)||!t.meaningIds.includes(pair.burdenMeaningId))continue;
    const ids=[pair.opportunityMeaningId,pair.burdenMeaningId];
    r.integrated.push({expressionIds:t.expressionIds.filter(id=>byExpr.get(id)!.bindingIds.some(b=>ids.includes(b))),meaningIds:ids,scope:"same_path_perspectives"});
  }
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
export function generateFullScopeReferenceCopy(p:NarrativePlan):CopyResult {
  const standard=renderCopy(p,"standard");
  if(standard.status!=="needs_review")return standard;
  const alternatives=[renderCopy(p,"concise"),renderCopy(p,"explained")];
  const passing=alternatives.find(r=>r.status==="generated");
  if(passing)return passing;
  // A scene is optional illustration, never a required meaning. Keep the
  // maximum authored scene count that fits, then fall back to neutral prose.
  if(standard.characters.body>policy.body[1]&&standard.appliedScenes.length){
    for(let budget=standard.appliedScenes.length-1;budget>=0;budget--){
      const candidate=renderCopy(p,"concise",budget);alternatives.push(candidate);
      if(candidate.status==="generated")return candidate;
      if(budget>0){const shareCandidate=renderCopy(p,"concise",budget,true);alternatives.push(shareCandidate);if(shareCandidate.status==="generated")return shareCandidate;}
    }
  }
  const distance=(r:CopyResult)=>Math.max(0,policy.body[0]-r.characters.body,r.characters.body-policy.body[1]);
  return [standard,...alternatives].filter(r=>r.status==="needs_review").sort((a,b)=>a.validation.errors.filter(e=>e!=="body_length").length-b.validation.errors.filter(e=>e!=="body_length").length||distance(a)-distance(b)||a.validation.voiceIssues.length-b.validation.voiceIssues.length||b.appliedScenes.length-a.appliedScenes.length)[0]??standard;
}

// New, separately approved publication contract; no service call sites changed.
import {checkAnnualRolePlan} from "./annualRolePreview";
import { generatePreviewCopy } from "./previewCopy";
export function generateYearlyCopy(p: NarrativePlan) { return generatePreviewCopy(p, checkPlan); }

