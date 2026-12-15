import type {Finding,Coexistence,FindingConflict} from "./interpretationTypes";
import {unique} from "./interpretationEvidence";
const carriers=(f:Finding)=>unique(f.paths.flatMap(p=>p.carrierIds));
export function resolveConflicts(findings:Finding[]){
 const conflicts:FindingConflict[]=[],coexistence:Coexistence[]=[];
 for(let i=0;i<findings.length;i++)for(let j=i+1;j<findings.length;j++){
  const a=findings[i],b=findings[j],ac=carriers(a),bc=carriers(b),shared=ac.filter(c=>bc.includes(c));
  const opposite=a.counterPaths.some(p=>p.carrierIds.some(c=>bc.includes(c)))||b.counterPaths.some(p=>p.carrierIds.some(c=>ac.includes(c)));
  conflicts.push({ruleId:"R22",findingIds:[a.id,b.id],kind:opposite?"opposing_directions":shared.length?"shared_ancestry":"independent",status:opposite?"unresolved":"coexisting",sharedCarrierIds:shared,reason:opposite?"no_approved_effect_resolution":shared.length?"shared_sources_not_independent_votes":"separate_paths_same_target_period"});
 }
 for(const a of findings.filter(f=>f.interpretation.opportunityCodes.length))for(const b of findings.filter(f=>f.interpretation.burdenCodes.length)){
  if(a.id===b.id)continue; // two labels on the same finding are not independent
  const ac=carriers(a),bc=carriers(b),differentA=ac.filter(c=>!bc.includes(c)),differentB=bc.filter(c=>!ac.includes(c));
  if(!differentA.length&&!differentB.length)continue;
  const shared=a.annualAnchorIds.filter(id=>b.annualAnchorIds.includes(id));
  const opposing=conflicts.some(c=>c.findingIds.includes(a.id)&&c.findingIds.includes(b.id)&&c.status==="unresolved");
  coexistence.push({ruleId:"R20",status:opposing?"unresolved":"coexisting",opportunityFindingId:a.id,burdenFindingId:b.id,opportunityCodes:a.interpretation.opportunityCodes,burdenCodes:b.interpretation.burdenCodes,annualAnchorIds:unique([...a.annualAnchorIds,...b.annualAnchorIds]),independentCarrierIds:unique([...differentA,...differentB]),reason:shared.length?"distinct_path_evidence_shared_annual_anchor":"distinct_paths_same_target_year"});
 }
 return {conflicts,coexistence};
}
