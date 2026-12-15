import {EvidenceIndex,unique,roleOf,carrier} from "./interpretationEvidence";
import type {EvidenceMember} from "./types";
import type {CompositeRuleId,Theme,Finding,Exclusion,EvidencePath,NatalAnalysis,TemporalAnalysis,Role,FindingAspect} from "./interpretationTypes";
const D="natal.day.stem";
const descriptors:Record<CompositeRuleId,{theme:Theme;opportunityCodes:string[];burdenCodes:string[]}>={
 R15:{theme:"resources_and_capacity",opportunityCodes:[],burdenCodes:["resource_commitment_and_capacity"]},
 R16:{theme:"requirements_and_support",opportunityCodes:["support_path_for_external_requirements"],burdenCodes:["external_requirements"]},
 R17:{theme:"activity_and_resources",opportunityCodes:["activity_to_resource_path"],burdenCodes:["output_consumption"]},
 R18:{theme:"shared_resources",opportunityCodes:[],burdenCodes:["shared_resource_allocation"]},
 R25:{theme:"support_and_self_direction",opportunityCodes:["support_and_peer_basis"],burdenCodes:[]}
};
const ids=Object.keys(descriptors) as CompositeRuleId[];
// Facets carry separate evidence identities. A supporting path can suggest
// a potential opportunity and a demand, but the common path is not two votes.
const facetRoles:Record<string,Role[]>={
 resource_commitment_and_capacity:["wealth"],support_path_for_external_requirements:["resource"],
 external_requirements:["officer"],activity_to_resource_path:["output","wealth"],output_consumption:["output"],
 shared_resource_allocation:["peer","wealth"],support_and_peer_basis:["resource","peer"]};
function aspects(x:EvidenceIndex,ps:EvidencePath[],codes:string[]):FindingAspect[]{
 return codes.map(code=>{
  const members=unique(ps.flatMap(p=>p.memberIds)).map(id=>x.members.get(id)!).filter(m=>{const r=roleOf(m);return !!r&&facetRoles[code].includes(r);});
  const memberIds=members.map(m=>m.id);
  return {code,memberIds,factIds:unique(members.flatMap(m=>x.factIds(m))),carrierIds:unique(members.map(carrier)),pathKeys:unique(ps.filter(p=>p.memberIds.some(id=>memberIds.includes(id))).map(p=>p.memberIds.join(">")))};
 }).filter(a=>a.memberIds.length>0);
}
export function evaluateCompositeRules(x:EvidenceIndex,n:NatalAnalysis,t:TemporalAnalysis):{findings:Finding[];exclusions:Exclusion[]}{
 const b=x.bundle,findings:Finding[]=[],exclusions:Exclusion[]=[];
 const fatal=b.schemaVersion!=="UNLOG_EVIDENCE_V1"||b.rulebookVersion!=="1.0.0"||b.strengthVersion!=="D_FROZEN_V1"||b.activeSemanticRuleIds.length!==0||b.invalidEvidence.length>0||!b.natal.dayMaster||!b.natal.season||!b.strength||x.facts.get("natal.strength")?.value!==b.strength?.score||x.facts.get("natal.month.season")?.value!==b.natal.season?.season||!b.temporal.annual||!x.members.has(D)||b.missingEvidence.some(e=>e.field.startsWith("pillars.")||e.field.startsWith("hiddenStems.")||e.field.startsWith("natal."));
 if(fatal){return {findings,exclusions:ids.map(ruleId=>({ruleId,reason:"incomplete_or_invalid_required_evidence",memberIds:[]}))};}
 const strength=b.strength!;
 const paths:Record<CompositeRuleId,EvidencePath[]>={R15:[],R16:[],R17:[],R18:[],R25:[]};
 const add=(id:CompositeRuleId,p:EvidencePath|null)=>{if(p&&p.annualAnchorIds.length)paths[id].push(p);};
 for(const w of x.of("wealth")){
  if(w.scope==="annual")add("R15",x.path([D,w.id],[{from:D,to:w.id,effect:"wealth"}]));
  for(const o of x.of("output")){
   if(o.scope===w.scope)continue; // another layer must participate
   const p=x.path([D,o.id,w.id],[{from:D,to:o.id,effect:"drain"},{from:o.id,to:w.id,effect:"drain"}]);
   add("R17",p);
   if(p?.annualAnchorIds.length)add("R15",x.path([D,o.id,w.id],[...p.edges,{from:D,to:w.id,effect:"wealth"}]));
  }
  for(const p of x.of("peer")){
   if(p.scope===w.scope)continue;
   add("R18",x.path([D,p.id,w.id],[{from:D,to:p.id,effect:"same"},{from:p.id,to:w.id,effect:"wealth"}]));
  }
 }
 for(const o of x.of("officer"))for(const r of x.of("resource")){
  if(o.scope===r.scope)continue;
  add("R16",x.path([o.id,r.id,D],[{from:o.id,to:r.id,effect:"drain"},{from:r.id,to:D,effect:"drain"}]));
 }
 for(const r of x.of("resource"))for(const p of x.of("peer")){
  // Two different annual carriers may show a shared period but still need
  // natal context; other layers are preserved where they exist.
  add("R25",x.path([r.id,D,p.id],[{from:r.id,to:D,effect:"drain"},{from:D,to:p.id,effect:"same"}]));
 }
 for(const id of ids){
  const ps=paths[id];if(!ps.length){exclusions.push({ruleId:id,reason:"no_distinct_visible_annual_anchored_role_path",memberIds:[]});continue;}
  // Include relevant natal role carriers and their root/exposure links as
  // context only. Hidden-only candidates never activate a composite rule.
  const roleSet=new Set<Role>();
  for(const p of ps)for(const mid of p.memberIds){const m=x.members.get(mid);const r=m&&roleOf(m);if(r)roleSet.add(r);}
  const natalRelevant=b.members.filter(m=>m.scope==="natal"&&x.known(m)&&(m.id===D||!!roleOf(m)&&roleSet.has(roleOf(m)!)));
  const natalIds=new Set(natalRelevant.map(m=>m.id));
  const matches=[...b.rootMatches,...b.exposureMatches].filter(m=>m.memberIds.some(id=>natalIds.has(id))&&m.memberIds.every(id=>{const mm=x.members.get(id);return !!mm&&x.known(mm);}));
  const supportMatchIds=unique(matches.map(m=>m.id));
  const natalContextFactIds=unique([...natalRelevant.flatMap(m=>x.factIds(m)),...matches.flatMap(m=>m.memberIds.flatMap(mid=>x.factIds(x.members.get(mid)!))),...["natal.month.season","natal.strength"].filter(fid=>x.facts.has(fid))]);
  const memberIds=new Set(ps.flatMap(p=>p.memberIds));
  const counterPaths:EvidencePath[]=[];
  // R26/R27 are NOT active: these are only opposite control directions,
  // never an independent interpretation or a conclusion about effect.
  const counterPairs:Record<CompositeRuleId,[Role,Role][]>={
   R15:[["peer","wealth"],["wealth","resource"]],
   R16:[["wealth","resource"],["output","officer"]],
   R17:[["resource","output"],["peer","wealth"]],
   R18:[["officer","peer"]],
   R25:[["wealth","resource"],["officer","peer"],["resource","output"]]};
  for(const [a,c] of counterPairs[id])for(const m of x.of(a))for(const k of x.of(c)){
   if(!memberIds.has(m.id)&&!memberIds.has(k.id))continue;
   if(m.scope==="natal"&&k.scope==="natal")continue;
   const cp=x.path([m.id,k.id],[{from:m.id,to:k.id,effect:"wealth"}]);
   if(cp)counterPaths.push(cp);
  }
  const anchors=unique(ps.flatMap(p=>p.annualAnchorIds)),origins=unique(ps.flatMap(p=>p.originIds));
  const related=t.relationGroups.filter(g=>g.candidateMemberIds.some(mid=>anchors.includes(mid))&&g.candidateMemberIds.some(mid=>!anchors.includes(mid)));
  const limitingReasons=["direction_not_effect_strength_or_outcome","candidate_d_not_fortune_score"];
  if(!b.temporal.targetDaeun)limitingReasons.push("missing_or_ambiguous_daeun");
  if(b.natal.birthTimeUnknown)limitingReasons.push("unknown_hour");
  if(["very_weak","very_strong"].includes(strength.level))limitingReasons.push("extreme_strength_no_special_pattern");
  if(["balanced","balanced_weak","balanced_strong"].includes(strength.level))limitingReasons.push("balanced_range_no_direction_from_strength_alone");
  if(counterPaths.length)limitingReasons.push("structural_counter_directions_effect_unresolved");
  if(related.some(g=>g.status==="unresolved"))limitingReasons.push("ambiguous_or_mixed_relation_membership");
  const opportunities=aspects(x,ps,descriptors[id].opportunityCodes),burdens=aspects(x,ps,descriptors[id].burdenCodes);
  const capacityContext:Finding["capacityContext"]=strength.level==="weak"?"lower_relative_support":strength.level==="strong"?"higher_relative_support":["very_weak","very_strong"].includes(strength.level)?"extreme_limited":"balanced_unresolved";
  // No claim of benefit even for weak/strong: strength is a contextual condition.
  findings.push({id,ruleId:id,theme:descriptors[id].theme,status:!b.temporal.targetDaeun||b.natal.birthTimeUnknown||["very_weak","very_strong"].includes(strength.level)?"limited":"candidate",paths:ps,supportingFactIds:unique(ps.flatMap(p=>p.factIds)),supportingOriginIds:origins,annualAnchorIds:anchors,natalContextFactIds,supportingMatchIds:supportMatchIds,counterPaths,relationGroupIds:related.map(g=>g.id).sort(),limitingReasons,strengthLevel:strength.level,capacityContext,interpretation:{opportunityCodes:opportunities.map(a=>a.code),burdenCodes:burdens.map(a=>a.code),opportunities,burdens,effect:"not_determined"}});
 }
 return {findings,exclusions};
}
