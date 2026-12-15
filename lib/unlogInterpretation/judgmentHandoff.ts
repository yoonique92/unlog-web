import {EvidenceIndex,roleOf,unique} from "./interpretationEvidence";
import type {Finding,FindingConflict,JudgmentHandoff,JudgmentUnit,JudgmentFacet,NatalAnalysis,TemporalAnalysis,InterpretationResult,EvidencePath} from "./interpretationTypes";
type Entry={finding:Finding;path:EvidencePath};
const pathKey=(p:EvidencePath)=>p.memberIds.join(">");
const uniquePaths=(ps:EvidencePath[])=>[...new Map(ps.map(p=>[p.edges.map(e=>e.from+"|"+e.to+"|"+e.effect).sort().join(";"),p])).values()];
/** Lossless grouping of existing rule paths. No new meaning, effect or ranking. */
export function buildJudgmentHandoff(x:EvidenceIndex,natal:NatalAnalysis,temporal:TemporalAnalysis,findings:Finding[],conflicts:FindingConflict[],primary:InterpretationResult["primary"]):JudgmentHandoff{
 const groups=new Map<string,{family:JudgmentUnit["family"];focusMemberId:string|null;entries:Entry[]}>();
 for(const f of findings)for(const p of f.paths){
  const family:JudgmentUnit["family"]=f.id==="R16"?"requirements_and_support":f.id==="R25"?"support_and_self_direction":"resource_relationships";
  const focusMemberId=family==="resource_relationships"?p.memberIds.find(id=>{const m=x.members.get(id);return !!m&&roleOf(m)==="wealth";})??null:null;
  // Only the same actual wealth carrier AND same annual anchor set may share
  // a resource unit. Different years/layers/wealth carriers never collapse.
  const id=[family,focusMemberId??"-",...p.annualAnchorIds].join("|");
  const g=groups.get(id)??{family,focusMemberId,entries:[]};g.entries.push({finding:f,path:p});groups.set(id,g);
 }
 const units:JudgmentUnit[]=[...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,g])=>{
  const ps=g.entries.map(e=>e.path),fs=[...new Map(g.entries.map(e=>[e.finding.id,e.finding])).values()];
  const memberIds=unique(ps.flatMap(p=>p.memberIds)),members=memberIds.map(mid=>x.describe(x.members.get(mid)!));
  const annualAnchorIds=unique(ps.flatMap(p=>p.annualAnchorIds)),factIds=unique(ps.flatMap(p=>p.factIds));
  const facets:JudgmentFacet[]=[];
  for(const f of fs){
   const fp=g.entries.filter(e=>e.finding.id===f.id).map(e=>e.path);
   const keys=unique(fp.map(pathKey)),mids=unique(fp.flatMap(p=>p.memberIds));
   for(const kind of ["opportunity","burden"] as const)for(const a of kind==="opportunity"?f.interpretation.opportunities:f.interpretation.burdens){
    const memberIds=a.memberIds.filter(mid=>mids.includes(mid));
    const pathKeys=a.pathKeys.filter(k=>keys.includes(k));
    if(memberIds.length&&pathKeys.length)facets.push({ruleId:f.id,kind,code:a.code,memberIds,factIds:unique(memberIds.flatMap(mid=>x.factIds(x.members.get(mid)!))),pathKeys});
   }
  }
  const matches=[...x.bundle.rootMatches,...x.bundle.exposureMatches].filter(m=>m.memberIds.every(mid=>{const member=x.members.get(mid);return !!member&&x.known(member);}));
  const directContextMatchIds=unique(matches.filter(m=>m.memberIds.some(mid=>mid!=="natal.day.stem"&&memberIds.includes(mid))).map(m=>m.id));
  const dayMasterMatchIds=unique(matches.filter(m=>m.memberIds.includes("natal.day.stem")).map(m=>m.id));
  // Only an actual unit member is a relevant endpoint. An unrelated counter
  // direction stays in the original findings, not this unit's handoff.
  const cps=uniquePaths(fs.flatMap(f=>f.counterPaths).filter(p=>p.memberIds.some(mid=>memberIds.includes(mid))));
  return {id,family:g.family,focusMemberId:g.focusMemberId,annualAnchorIds,findingIds:fs.map(f=>f.id),pathReferences:g.entries.map(e=>({findingId:e.finding.id,pathKey:pathKey(e.path)})),
   memberIds,members,factIds,originIds:unique(ps.flatMap(p=>p.originIds)),carrierIds:unique(ps.flatMap(p=>p.carrierIds)),
   natalMemberIds:members.filter(m=>m.scope==="natal").map(m=>m.id),daeunMemberIds:members.filter(m=>m.scope==="daeun").map(m=>m.id),facets,directContextMatchIds,dayMasterMatchIds,
   annualCounterPaths:cps.filter(p=>p.annualAnchorIds.length>0),backgroundCounterPaths:cps.filter(p=>!p.annualAnchorIds.length),
   relationGroupIds:unique(temporal.relationGroups.filter(r=>r.candidateMemberIds.some(mid=>annualAnchorIds.includes(mid))&&r.candidateMemberIds.some(mid=>memberIds.includes(mid)&&!annualAnchorIds.includes(mid))).map(r=>r.id)),
   limitations:unique(fs.flatMap(f=>f.limitingReasons)),status:fs.some(f=>f.status==="limited")?"limited":"candidate",effect:"not_determined"};
 });
 const eligibleUnitIds=units.filter(u=>u.status==="candidate"&&u.findingIds.some(id=>primary.findingIds.includes(id))).map(u=>u.id);
 const limitedUnitIds=units.filter(u=>u.status==="limited").map(u=>u.id);
 const structuralTensions=conflicts.filter(c=>c.kind==="structural_tension");
 const unresolvedSemanticConflicts=conflicts.filter(c=>c.status==="unresolved");
 const readiness:JudgmentHandoff["readiness"]=primary.status==="no_supported_finding"||primary.status==="unresolved"?"blocked":primary.status==="limited"||!eligibleUnitIds.length?"limited":eligibleUnitIds.length>1?"bounded_parallel":units.find(u=>u.id===eligibleUnitIds[0])!.facets.length>1?"bounded_composite":"bounded_single";
 return {version:"UNLOG_JUDGMENT_HANDOFF_V1",readiness,units,eligibleUnitIds,limitedUnitIds,ranking:readiness==="blocked"||readiness==="limited"?"none":eligibleUnitIds.length===1?"only_eligible_unit":"not_established",structuralTensions,unresolvedSemanticConflicts,
 context:natal.strength?{season:natal.season,strengthLevel:natal.strength.level,strengthScore:natal.strength.score,monthCommand:natal.strength.totals.monthCommand,roots:natal.strength.totals.roots}:null,
 prohibitedInferences:["actual_effect_or_outcome","fortune_ranking_by_counts","dominant_theme_without_evidence","context_as_judgment","relation_transformation","new_semantic_rule","generic_fallback"]};
}
