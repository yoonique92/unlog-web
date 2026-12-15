import type {Finding,FindingConflict,InterpretationResult} from "./interpretationTypes";
// No arbitrary weights or rule-ID tie breakers. Distinct semantic themes
// cannot dominate one another merely because one has more edges.
export function selectPrimary(findings:Finding[],conflicts:FindingConflict[],hasAnnual:boolean):InterpretationResult["primary"]{
 if(!hasAnnual||!findings.length)return {status:"no_supported_finding",findingIds:[],secondaryFindingIds:[],reason:"no_valid_annual_anchored_composite"};
 const candidates=findings.filter(f=>f.status==="candidate");
 if(!candidates.length)return {status:"limited",findingIds:findings.map(f=>f.id),secondaryFindingIds:[],reason:"all_candidates_have_material_input_or_strength_limit"};
 const ids=candidates.map(f=>f.id),secondaryFindingIds=findings.filter(f=>f.status==="limited").map(f=>f.id);
 if(conflicts.some(c=>c.status==="unresolved"&&c.findingIds.every(id=>ids.includes(id))))return {status:"unresolved",findingIds:ids,secondaryFindingIds,reason:"opposing_paths_without_approved_resolution"};
 if(ids.length===1)return {status:"selected",findingIds:ids,secondaryFindingIds,reason:"only_eligible_annual_anchored_theme_not_outcome_certainty"};
 return {status:"co_primary",findingIds:ids,secondaryFindingIds,reason:"distinct_eligible_themes_no_evidence_of_dominance"};
}
