import {EvidenceIndex,carrier,unique,roleOf} from "./interpretationEvidence";
import type {EvidenceMember,EvidenceMatch} from "./types";
import type {NatalAnalysis,TemporalAnalysis,Finding,JudgmentHandoff,JudgmentUnit,EvidencePath,TrialRuleId} from "./interpretationTypes";
import type {SemanticJudgment,NatalInterpretation,AnnualInteraction,QualifiedClaim,ClaimCode,CriterionId,JudgmentConnection,CoreGroup,ClaimReference,J01EvidenceScope} from "./judgmentCriteriaTypes";
const D="natal.day.stem",MONTH="natal.month.branch";
const key=(p:EvidencePath)=>p.memberIds.join(">");
const pathIdentity=(p:EvidencePath)=>key(p)+"|"+p.edges.map(e=>e.from+":"+e.to+":"+e.effect).sort().join(",");
const dedup=(ps:EvidencePath[])=>[...new Map(ps.map(p=>[pathIdentity(p),p])).values()].sort((a,b)=>pathIdentity(a).localeCompare(pathIdentity(b)));
const subtype:Readonly<Record<string,ClaimCode>>={"정인":"established_knowledge_support","편인":"selective_knowledge_support","비견":"similar_role_independent_share","겁재":"shared_resource_allocation_perspective","식신":"creation_completion_activity","상관":"expression_improvement_activity"};
const baseCodes:Readonly<Record<string,ClaimCode>>={"resource_commitment_and_capacity":"resource_commitment_and_capacity","support_path_for_external_requirements":"support_path_for_external_requirements","external_requirements":"external_requirements","activity_to_resource_path":"activity_to_resource_path","output_consumption":"output_consumption","shared_resource_allocation":"shared_resource_allocation","support_and_peer_basis":"support_and_peer_basis"};
const isSupport=(e:string|null)=>e==="same"||e==="resource";
const isDrain=(e:string|null)=>e==="drain"||e==="control"||e==="wealth";
const knownMember=(x:EvidenceIndex,id:string)=>{const m=x.members.get(id);return m&&x.known(m)?m:null;};
const origins=(x:EvidenceIndex,ids:string[])=>unique(ids.flatMap(id=>x.facts.get(id)?.originIds??[]));
const factsFor=(x:EvidenceIndex,ids:string[])=>unique(ids.flatMap(id=>{const m=knownMember(x,id);return m?x.factIds(m):[];}));
const allMatches=(x:EvidenceIndex)=>[...x.bundle.rootMatches,...x.bundle.exposureMatches].filter(m=>m.memberIds.every(id=>!!knownMember(x,id)));
function natalContext(x:EvidenceIndex,n:NatalAnalysis):NatalInterpretation{
 const ms=n.members.filter(m=>m.id!==D),matches=allMatches(x),day=matches.filter(m=>m.memberIds.includes(D));
 const month=knownMember(x,MONTH),monthDirection=month?x.edge(D,MONTH)?.effect??null:null;
 return {strengthLevel:n.strength?.level??null,monthDirection,monthMemberId:month?MONTH:null,
 exactDayRootIds:day.filter(m=>m.kind==="same_stem_root").map(m=>m.id).sort(),
 sameElementDaySupportIds:day.filter(m=>m.kind==="same_element_support").map(m=>m.id).sort(),
 exposureIds:matches.filter(m=>m.kind==="exact_stem_exposure").map(m=>m.id).sort(),
 supportMemberIds:unique(ms.filter(m=>isSupport(m.dayEffect)).map(m=>m.id)),
 drainControlMemberIds:unique(ms.filter(m=>isDrain(m.dayEffect)).map(m=>m.id)),
 status:n.status==="known"&&monthDirection?"known":"limited",factIds:unique(n.factIds),effect:"not_determined"};
}
function actualPaths(u:JudgmentUnit,findings:Finding[]){
 return u.pathReferences.flatMap(ref=>{const f=findings.find(f=>f.id===ref.findingId);const p=f?.paths.find(p=>key(p)===ref.pathKey);return f&&p?[{f,p,ref}]:[];});
}
// Only replace actual annual endpoints with visible, known, nonannual endpoints
// of the same exact ten-god. Preserve all nonannual endpoints and edge directions.
function backgroundAnalogues(x:EvidenceIndex,p:EvidencePath):EvidencePath[]{
 const opts=p.memberIds.map(id=>{const m=knownMember(x,id);if(!m)return [];return m.scope!=="annual"?[m]:x.bundle.members.filter(a=>a.scope!=="annual"&&a.kind!=="hidden"&&a.id!==D&&a.tenGod===m.tenGod&&x.known(a));});
 const out:EvidencePath[]=[];
 function walk(ms:EvidenceMember[],i:number){
  if(i<opts.length){for(const m of opts[i])walk([...ms,m],i+1);return;}
  if(new Set(ms.map(carrier)).size!==ms.length)return;
  // A background analogue describes the same structural direction, not a
  // newly activated composite rule. Same-natal and same-daeun counterparts
  // can exist even where the annual rule requires different scopes.
  // Exact subtype, retained endpoints, distinct carriers and actual edges
  // remain mandatory.
  const map=new Map(p.memberIds.map((id,k)=>[id,ms[k].id]));
  const q=x.path(ms.map(m=>m.id),p.edges.map(e=>({from:map.get(e.from)!,to:map.get(e.to)!,effect:e.effect})));
  if(q&&!q.annualAnchorIds.length)out.push(q);
 }
 walk([],0);return dedup(out);
}
function directRelations(t:TemporalAnalysis,u:JudgmentUnit,ids:string[]){
 const related=new Set([...u.memberIds,...ids]);
 // Actual annual participants and directly relevant natal month/root endpoints;
 // ambiguous membership remains a limitation, never a confirmed effect.
 return unique(t.relationGroups.filter(g=>g.candidateMemberIds.some(id=>u.annualAnchorIds.includes(id))&&g.candidateMemberIds.some(id=>related.has(id)&&!u.annualAnchorIds.includes(id))).map(g=>g.id));
}
function relevantMatches(x:EvidenceIndex,u:JudgmentUnit){
 return allMatches(x).filter(m=>m.memberIds.includes(D)||m.memberIds.some(id=>id!==D&&u.memberIds.includes(id)));
}
export function buildSemanticJudgment(x:EvidenceIndex,n:NatalAnalysis,t:TemporalAnalysis,findings:Finding[],h:JudgmentHandoff):SemanticJudgment{
 const natalInterpretation=natalContext(x,n),claims:QualifiedClaim[]=[],annualInteraction:AnnualInteraction[]=[],judgmentConnections:JudgmentConnection[]=[];
 const blocked=h.readiness==="blocked"||!x.bundle.strength||!x.bundle.temporal.annual||x.bundle.invalidEvidence.length>0;
 const limited=h.readiness==="limited"||n.status==="limited"||!x.bundle.temporal.targetDaeun||["very_weak","very_strong"].includes(n.strength?.level??"");
 const eligible=h.units.filter(u=>h.eligibleUnitIds.includes(u.id)&&u.status==="candidate");
 function claim(u:JudgmentUnit,criterion:CriterionId,code:ClaimCode,refs:ClaimReference[],ids:string[],extraFacts:string[]=[],matches:EvidenceMatch[]=[],relations:string[]=[],source:QualifiedClaim["source"]="approved_conditional_product_policy",extraLimits:string[]=[],j01Evidence?:J01EvidenceScope){
  if(!refs.length)return;
  const memberIds=unique(j01Evidence?ids:[...ids,...matches.flatMap(m=>m.memberIds)]),factIds=unique([...factsFor(x,memberIds),...extraFacts.filter(id=>x.facts.has(id))]);
  if(!factIds.length)return;
  const refIds=refs.map(r=>r.findingId+"|"+r.pathKey).sort();
  const id=[criterion,code,u.id,...refIds,...unique(ids)].join("::");
  const ruleIds:TrialRuleId[]=[...new Set(refs.map(r=>r.findingId))];
  if(criterion==="J01"&&n.status==="known")ruleIds.unshift("R09");
  claims.push({id,criterion,code,unitId:u.id,ruleIds,memberIds,factIds,originIds:unique([...origins(x,factIds),...(j01Evidence?[]:matches.flatMap(m=>m.originIds))]),matchIds:unique(matches.map(m=>m.id)),relationGroupIds:unique(relations),pathReferences:refs,source,status:limited||u.status==="limited"?"limited":"conditional",effect:"not_determined",limitations:unique([...u.limitations,...extraLimits,"no_confirmed_effect_or_event"]),...(j01Evidence?{j01Evidence}:{})});
 }
 if(!blocked)for(const u of h.units){
  const paths=actualPaths(u,findings),matches=relevantMatches(x,u),contextIds=unique([D,MONTH,...matches.flatMap(m=>m.memberIds)].filter(id=>!!knownMember(x,id)));
  const level=n.strength?.level,month=natalInterpretation.monthDirection;
  const supportPaths=paths.filter(({p})=>p.memberIds.some(id=>{const m=knownMember(x,id);return !!m&&(roleOf(m)==="resource"||roleOf(m)==="peer");}));
  const activityPaths=paths.filter(({f})=>f.id==="R17");
  const actualDrain=natalInterpretation.drainControlMemberIds;
  // J01 describes natal conditions alongside a specific annual path. It does
  // not make the whole natal context or a root/exposure match a path endpoint.
  function contextualClaim(code:ClaimCode,selected:typeof paths,conditionIds:string[]=[],conditionMatches:EvidenceMatch[]=[],explicitControls?:EvidencePath[]){
   const ids=unique(selected.flatMap(a=>a.p.memberIds)),anchors=unique(selected.flatMap(a=>a.p.annualAnchorIds));
   const directCarriers=new Set(ids.filter(id=>id!==D).flatMap(id=>{const m=knownMember(x,id);return m?[carrier(m)]:[];}));
   const directlyLinked=allMatches(x).filter(m=>m.memberIds.some(id=>{const member=knownMember(x,id);return !!member&&id!==D&&(ids.includes(id)||directCarriers.has(carrier(member)));}));
   const counterPaths=dedup(explicitControls??u.annualCounterPaths.concat(u.backgroundCounterPaths).filter(q=>q.memberIds.some(id=>id!==D&&ids.includes(id))));
   const counterIds=counterPaths.flatMap(p=>p.memberIds);
   const relevantIds=new Set([...ids,...counterIds,...directlyLinked.flatMap(m=>m.memberIds)]);
   // Only the actual path's annual anchors and directly linked endpoints go
   // into direct relation references. Month/day-root contextual links stay
   // available separately, including unresolved/ambiguous membership.
   const relations=unique(t.relationGroups.filter(g=>g.candidateMemberIds.some(id=>anchors.includes(id))&&g.candidateMemberIds.some(id=>relevantIds.has(id)&&!anchors.includes(id)&&id!==D)).map(g=>g.id));
   const backgroundIds=unique([MONTH,...matches.filter(m=>m.memberIds.includes(D)).flatMap(m=>m.memberIds)]);
   const backgroundRelationGroupIds=unique(t.relationGroups.filter(g=>g.candidateMemberIds.some(id=>anchors.includes(id))&&g.candidateMemberIds.some(id=>backgroundIds.includes(id)&&!anchors.includes(id)&&id!==D)).map(g=>g.id)).filter(id=>!relations.includes(id));
   const conditionMemberIds=unique([MONTH,...conditionIds,...conditionMatches.flatMap(m=>m.memberIds)].filter(id=>!!knownMember(x,id)));
   const relatedMatchFactIds=factsFor(x,directlyLinked.flatMap(m=>m.memberIds));
   const scope:J01EvidenceScope={backgroundRef:"natalInterpretation",conditionMemberIds,conditionFactIds:unique([...factsFor(x,conditionMemberIds),...["natal.strength","natal.month.season"].filter(id=>x.facts.has(id))]),
    conditionMatchIds:unique(conditionMatches.map(m=>m.id)),relatedMatchFactIds,relatedMatchOriginIds:unique([...origins(x,relatedMatchFactIds),...directlyLinked.flatMap(m=>m.originIds)]),
    counterPaths,backgroundRelationGroupIds};
   claim(u,"J01",code,selected.map(a=>a.ref),ids,[],directlyLinked,relations,"approved_conditional_product_policy",[],scope);
  }
  // The approved conditions (including frozen strength) are unchanged.
  if(!limited&&natalInterpretation.status==="known"&&month){
   if(isSupport(month)&&["balanced_strong","strong"].includes(level??"")&&natalInterpretation.exactDayRootIds.length&&activityPaths.length)
    contextualClaim("rooted_support_with_activity_resource_path",activityPaths,[],allMatches(x).filter(m=>natalInterpretation.exactDayRootIds.includes(m.id)));
   if(isSupport(month)&&["balanced_weak","weak"].includes(level??"")&&actualDrain.length)
    contextualClaim("support_and_drain_control_context",paths,actualDrain);
   if(isDrain(month)&&level==="weak"&&supportPaths.length)
    contextualClaim("support_under_control_or_drain_context",supportPaths);
   const supportIds=unique(supportPaths.flatMap(a=>a.p.memberIds).filter(id=>{const m=knownMember(x,id);return !!m&&roleOf(m)==="resource";}));
   const controls=u.annualCounterPaths.concat(u.backgroundCounterPaths).filter(p=>p.edges.some(e=>e.effect==="wealth"&&supportIds.includes(e.to)));
   if(controls.length)contextualClaim("support_with_control_direction",supportPaths,[],[],controls);
  }
  // Existing aspect codes retained as allowed perspectives, not predictions.
  for(const a of u.facets){
   const refs=paths.filter(z=>z.f.id===a.ruleId&&a.pathKeys.includes(z.ref.pathKey)).map(z=>z.ref);
   const code=baseCodes[a.code];if(code)claim(u,"J02",code,refs,a.memberIds,[],[],[],"existing_rule");
  }
  for(const {f,p,ref} of paths){
   for(const id of p.memberIds){
    const m=knownMember(x,id);if(!m||m.kind==="hidden"||!m.tenGod||id===D)continue;
    const role=roleOf(m),code=subtype[m.tenGod];
    const valid=role==="resource"&&(f.id==="R16"||f.id==="R25")||role==="peer"&&(f.id==="R18"||f.id==="R25")||role==="output"&&f.id==="R17";
    if(code&&valid)claim(u,"J02",code,[ref],p.memberIds,[],matches.filter(a=>a.memberIds.includes(id)),directRelations(t,u,[id]));
   }
   const background=backgroundAnalogues(x,p);
   const counters=dedup(u.annualCounterPaths.filter(q=>q.memberIds.some(id=>id!==D&&p.memberIds.includes(id))));
   const tags:AnnualInteraction["tags"]=[background.length?"existing_structure_reconnected":"annual_connection_added"];
   if(p.scopes.includes("daeun"))tags.push("daeun_mediated");
   if(counters.length)tags.push("annual_counter_direction");
   const ids=unique([...p.memberIds,...background.flatMap(q=>q.memberIds),...counters.flatMap(q=>q.memberIds)]);
   const factIds=factsFor(x,ids);
   annualInteraction.push({unitId:u.id,ruleId:f.id,pathKey:ref.pathKey,memberIds:p.memberIds,annualAnchorIds:p.annualAnchorIds,factIds,originIds:origins(x,factIds),tags,backgroundAnalogues:background,counterPaths:counters,effect:"not_determined"});
   for(const tag of tags)claim(u,"J03",tag,[ref],tag==="existing_structure_reconnected"?[...p.memberIds,...background.flatMap(q=>q.memberIds)]:tag==="annual_counter_direction"?[...p.memberIds,...counters.flatMap(q=>q.memberIds)]:p.memberIds,[],[],directRelations(t,u,contextIds),"approved_conditional_product_policy",tag==="annual_connection_added"?["new_structural_connection_only_not_first_event"]:[]);
  }
 }
 // A real annual counter-direction must bridge distinct non-day endpoints
 // across different families. Do not use mere shared anchors or background edges.
 if(!blocked&&!limited)for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
  const a=eligible[i],b=eligible[j];if(a.family===b.family)continue;
  for(const p of dedup([...a.annualCounterPaths,...b.annualCounterPaths])){
   if(!p.annualAnchorIds.length)continue;
   for(const e of p.edges){
    if(e.effect!=="wealth"||e.from===D||e.to===D)continue;
    if(!((a.memberIds.includes(e.from)&&b.memberIds.includes(e.to))||(b.memberIds.includes(e.from)&&a.memberIds.includes(e.to))))continue;
    const from=knownMember(x,e.from),to=knownMember(x,e.to);if(!from||!to||carrier(from)===carrier(to)||!x.edge(e.from,e.to,e.effect))continue;
    const unitIds:[string,string]=[a.id,b.id];const id=[...unitIds,e.from,e.to,e.effect].join("::");
    if(judgmentConnections.some(c=>c.id===id))continue;
    judgmentConnections.push({id,kind:"annual_control_tension",unitIds,edge:e,factIds:p.factIds,originIds:p.originIds,memberIds:p.memberIds,path:p,effect:"not_determined"});
   }
  }
 }
 const sortedClaims=[...new Map(claims.map(c=>[c.id,c])).values()].sort((a,b)=>a.id.localeCompare(b.id));
 const groups:CoreGroup[]=[];
 // Connected components retain explicit edges, not a transitive assertion of
 // harmony or dominance. No merges based on common day master or counts.
 if(!blocked&&!limited){
  const left=new Set(eligible.map(u=>u.id));
  while(left.size){
   const start=[...left].sort()[0];left.delete(start);
   const ids=[start];
   for(let i=0;i<ids.length;i++)for(const c of judgmentConnections.filter(c=>c.unitIds.includes(ids[i])))for(const id of c.unitIds)if(left.delete(id))ids.push(id);
   ids.sort();const connectionIds=judgmentConnections.filter(c=>c.unitIds.every(id=>ids.includes(id))).map(c=>c.id).sort();
   groups.push({id:ids.join("::"),unitIds:ids,claimIds:sortedClaims.filter(c=>ids.includes(c.unitId)).map(c=>c.id),connectionIds,kind:ids.length>1?"composite":"single",reason:ids.length>1?"explicit_connected_annual_directions":"one_eligible_unit"});
  }
 }
 const status:SemanticJudgment["coreJudgment"]["status"]=blocked?"blocked":limited?"limited":groups.length===0?"blocked":groups.length>1?"parallel":groups[0].kind==="composite"?"composite":"single";
 const allowedClaims=status==="blocked"||status==="limited"?[]:unique(groups.flatMap(g=>g.claimIds));
 return {version:"UNLOG_SEMANTIC_JUDGMENT_V1",criteria:["J01","J02","J03","J04"],natalInterpretation,annualInteraction,claims:sortedClaims,coreJudgment:{status,groups,reason:status==="blocked"?"no_authorized_annual_claim":status==="limited"?"existing_input_or_strength_limit":status==="parallel"?"independent_groups_no_approved_priority":status==="composite"?"explicit_annual_connections_without_effect_resolution":"only_eligible_unit"},
 supportingJudgments:h.units.map(u=>({unitId:u.id,claimIds:sortedClaims.filter(c=>c.unitId===u.id&&c.criterion==="J01").map(c=>c.id),reason:"conditional_context_not_separate_rank" as const})).filter(s=>s.claimIds.length),
 judgmentConnections,ranking:status==="blocked"||status==="limited"?"none":eligible.length===1?"only_eligible_unit":"not_established",allowedClaims,
 prohibitedClaims:["actual_effect_or_outcome","fortune_ranking_by_counts_or_strength","dominant_theme_without_evidence","specific_future_event","context_as_new_judgment","relation_transformation","new_semantic_rule","generic_fallback"],
 limitations:unique([...h.units.flatMap(u=>u.limitations),"conditional_traditional_interpretation_policy_not_prediction","no_expert_validation","no_copy_generation","no_semantic_priority_from_prose_order"])};
}
