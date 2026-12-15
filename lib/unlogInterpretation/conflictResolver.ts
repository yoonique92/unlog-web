import type {Finding,Coexistence,FindingConflict} from "./interpretationTypes";
import {unique} from "./interpretationEvidence";
const carriers=(f:Finding)=>unique(f.paths.flatMap(p=>p.carrierIds));
export function resolveConflicts(findings:Finding[]){
 const conflicts:FindingConflict[]=[],coexistence:Coexistence[]=[];
 for(let i=0;i<findings.length;i++)for(let j=i+1;j<findings.length;j++){
  const a=findings[i],b=findings[j],ac=carriers(a),bc=carriers(b),shared=ac.filter(c=>bc.includes(c));
  // A shared annual anchor alone is not a conflict. Require both distinct
  // endpoints of an observed control edge to connect the two actual paths.
  const crosses=(p:Finding["counterPaths"][number])=>p.carrierIds.length===2&&((ac.includes(p.carrierIds[0])&&bc.includes(p.carrierIds[1]))||(bc.includes(p.carrierIds[0])&&ac.includes(p.carrierIds[1])));
  const crossing=[...a.counterPaths,...b.counterPaths].filter(crosses);
  const structuralCounterPaths=[...new Map(crossing.map(p=>[p.edges.map(e=>e.from+"|"+e.to+"|"+e.effect).sort().join(";"),p])).values()];
  // None of the approved composite rules asserts an effect or its negation.
  // Control directions are material uncertainty, NOT incompatible conclusions.
  // "coexisting" here means descriptions can be reported together, never
  // that the actual effects harmonize or that a counterpath is resolved.
  conflicts.push({ruleId:"R22",findingIds:[a.id,b.id],kind:structuralCounterPaths.length?"structural_tension":shared.length?"shared_ancestry":"independent",status:"coexisting",structuralCounterPaths,sharedCarrierIds:shared,reason:structuralCounterPaths.length?"control_direction_effect_unresolved_no_semantic_contradiction":shared.length?"shared_sources_not_independent_votes":"separate_paths_same_target_period"});
 }
 for(const a of findings.filter(f=>f.interpretation.opportunityCodes.length))for(const b of findings.filter(f=>f.interpretation.burdenCodes.length)){
  if(a.id===b.id)continue; // two labels on the same finding are not independent
  const ac=unique(a.interpretation.opportunities.flatMap(v=>v.carrierIds)),bc=unique(b.interpretation.burdens.flatMap(v=>v.carrierIds)),differentA=ac.filter(c=>!bc.includes(c)),differentB=bc.filter(c=>!ac.includes(c));
  if(!differentA.length||!differentB.length)continue;
  const shared=a.annualAnchorIds.filter(id=>b.annualAnchorIds.includes(id));
  const opposing=conflicts.some(c=>c.findingIds.includes(a.id)&&c.findingIds.includes(b.id)&&c.status==="unresolved");
  coexistence.push({ruleId:"R20",status:opposing?"unresolved":"coexisting",opportunityFindingId:a.id,burdenFindingId:b.id,opportunityCodes:a.interpretation.opportunityCodes,burdenCodes:b.interpretation.burdenCodes,annualAnchorIds:unique([...a.annualAnchorIds,...b.annualAnchorIds]),independentCarrierIds:unique([...differentA,...differentB]),opportunityFactIds:unique(a.interpretation.opportunities.flatMap(v=>v.factIds)),burdenFactIds:unique(b.interpretation.burdens.flatMap(v=>v.factIds)),reason:shared.length?"distinct_path_evidence_shared_annual_anchor":"distinct_paths_same_target_year"});
 }
 return {conflicts,coexistence};
}
