import type {EvidenceBundle} from "./types";
import {TRIAL_RULE_IDS,type InterpretationResult,type TrialRuleId} from "./interpretationTypes";
import {EvidenceIndex,unique} from "./interpretationEvidence";
import {analyzeNatal} from "./natalAnalyzer";
import {analyzeTemporal} from "./temporalAnalyzer";
import {evaluateCompositeRules} from "./compositeRules";
import {resolveConflicts} from "./conflictResolver";
import {selectPrimary} from "./themeSelector";
import {validateInterpretation} from "./interpretationValidation";
import {buildSemanticJudgment} from "./judgmentCriteria";
import {buildAnnualRoleExtension,type AnnualRoleOptions} from "./annualRoleExtension";
import {buildJudgmentHandoff} from "./judgmentHandoff";
/** Independent trial path only. No UI, context, copy or production caller. */
export function interpretEvidence(bundle:EvidenceBundle,annualRoles:AnnualRoleOptions={}):InterpretationResult{
 const x=new EvidenceIndex(bundle),natal=analyzeNatal(x),temporal=analyzeTemporal(x);
 const {findings,exclusions}=evaluateCompositeRules(x,natal,temporal);
 const {conflicts,coexistence}=resolveConflicts(findings),primary=selectPrimary(findings,conflicts,!!bundle.temporal.annual);
 const handoff=buildJudgmentHandoff(x,natal,temporal,findings,conflicts,primary);
 const semanticJudgment=buildSemanticJudgment(x,natal,temporal,findings,handoff);
 const appliedRuleIds:TrialRuleId[]=[];
 if(natal.status==="known")appliedRuleIds.push("R09");else exclusions.push({ruleId:"R09",reason:"natal_structure_partial_or_invalid",memberIds:[]});
 appliedRuleIds.push(...findings.map(f=>f.ruleId));
 if(coexistence.length)appliedRuleIds.push("R20");else exclusions.push({ruleId:"R20",reason:"no_distinct_opportunity_and_burden_paths",memberIds:[]});
 if(findings.length)appliedRuleIds.push("R24");else exclusions.push({ruleId:"R24",reason:"no_supported_finding",memberIds:[]});
 const observedFactIds=unique([...natal.factIds,...temporal.members.flatMap(m=>m.factIds)]);
 const judgmentFactIds=unique([...findings.flatMap(f=>[...f.supportingFactIds,...f.natalContextFactIds,...f.counterPaths.flatMap(p=>p.factIds)]),...(natal.status==="known"?["natal.month.season","natal.strength","natal.day.stem",...natal.compoundPaths.flatMap(p=>p.path.factIds)]:[])]);
 const usedFactIds=unique([...observedFactIds,...judgmentFactIds]);
 const usedOriginIds=unique(usedFactIds.flatMap(id=>x.facts.get(id)?.originIds??[]));
 const limitations=unique([...bundle.limitations.filter(s=>s!=="structural_only"&&s!=="no_semantic_rules_active"),"isolated_user_approved_trial","no_expert_or_predictive_validation","no_effect_strength_or_outcome_determination","no_unapproved_rules","no_user_context","no_copy_generation",...findings.flatMap(f=>f.limitingReasons)]);
 const unresolved=unique([...temporal.relationGroups.filter(g=>g.status==="unresolved").map(g=>g.id),...conflicts.filter(c=>c.status==="unresolved").map(c=>c.findingIds.join("|")), ...bundle.ambiguousEvidence.map(e=>e.field),...findings.filter(f=>f.counterPaths.length).map(f=>f.id+":structural_effect_unresolved")]);
 const result:InterpretationResult={schemaVersion:"UNLOG_INTERPRETATION_V1",mode:"isolated_trial",evidenceSchemaVersion:bundle.schemaVersion,calculationBaseCommit:bundle.calculationBaseCommit,rulebookVersion:bundle.rulebookVersion,targetYear:bundle.targetYear,verification:{userTrialApproved:true,documentaryStatus:"prior_review_not_independently_reverified",expertVerified:false,predictionValidated:false},trialRuleIds:TRIAL_RULE_IDS,appliedRuleIds,structuralRuleIds:bundle.structuralRuleIds,natal,temporal,findings,opportunityFindingIds:findings.filter(f=>f.interpretation.opportunityCodes.length).map(f=>f.id),burdenFindingIds:findings.filter(f=>f.interpretation.burdenCodes.length).map(f=>f.id),coexistence,conflicts,handoff,semanticJudgment,primary,exclusions,observedFactIds,judgmentFactIds,usedFactIds,usedOriginIds,unusedFactIds:unique(bundle.facts.map(f=>f.id).filter(id=>!judgmentFactIds.includes(id))),missingEvidence:bundle.missingEvidence,invalidEvidence:bundle.invalidEvidence,ambiguousEvidence:bundle.ambiguousEvidence,limitations,unresolved};
 const extension=buildAnnualRoleExtension(bundle,result,annualRoles);
 if(extension)result.annualRoleExtension=extension;
 const errors=validateInterpretation(bundle,result);
 if(errors.length)throw new Error("invalid interpretation result: "+errors.join(","));
 return result;
}

