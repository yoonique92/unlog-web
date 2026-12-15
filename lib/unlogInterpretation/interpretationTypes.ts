import type { EvidenceBundle, EvidenceMember, EvidenceIssue, EvidenceScope } from "./types";
import type { ElementEffect } from "../myeongri/elements";
export const TRIAL_RULE_IDS = ["R09","R15","R16","R17","R18","R20","R24","R25"] as const;
export type TrialRuleId=typeof TRIAL_RULE_IDS[number];
export type CompositeRuleId="R15"|"R16"|"R17"|"R18"|"R25";
export type DecisionStatus="selected"|"co_primary"|"limited"|"unresolved"|"no_supported_finding";
export type Role="wealth"|"officer"|"resource"|"output"|"peer";
export type Theme="resources_and_capacity"|"requirements_and_support"|"activity_and_resources"|"shared_resources"|"support_and_self_direction";
export interface EvidencePath {
 memberIds:string[];factIds:string[];originIds:string[];carrierIds:string[];
 edges:{from:string;to:string;effect:ElementEffect}[];
 annualAnchorIds:string[];scopes:EvidenceScope[];
}
export interface StructureMember {
 id:string;scope:EvidenceScope;position?:EvidenceMember["position"];kind:EvidenceMember["kind"];symbol:string;element:EvidenceMember["element"];role?:EvidenceMember["role"];tenGod:string|null;
 dayEffect:ElementEffect|null;carrierId:string;factIds:string[];
}
export interface NatalAnalysis {
 ruleId:"R09";status:"known"|"limited";dayMaster:EvidenceBundle["natal"]["dayMaster"];season:EvidenceBundle["natal"]["season"];strength:EvidenceBundle["strength"];
 visibleElements:EvidenceBundle["natal"]["visibleElements"];birthTimeUnknown:boolean;members:StructureMember[];
 exactRootIds:string[];sameElementSupportIds:string[];exposureIds:string[];supportingMemberIds:string[];drainingMemberIds:string[];wealthMemberIds:string[];controllingMemberIds:string[];factIds:string[];
}
export interface RelationGroup {
 id:string;relationIds:string[];names:string[];status:"unresolved"|"observed";candidateMemberIds:string[];confirmedMemberIds:string[];
 observations:EvidenceBundle["relations"][number]["observations"];overlapGroupIds:string[];effect:"not_determined";
}
export interface TemporalAnalysis {
 targetYear:number;annual:EvidenceBundle["temporal"]["annual"];daeun:EvidenceBundle["temporal"]["targetDaeun"];members:StructureMember[];
 // Directions are observations, never independent weights or activated effects.
 connections:EvidencePath[];relationGroups:RelationGroup[];
}
export interface Finding {
 id:CompositeRuleId;ruleId:CompositeRuleId;theme:Theme;status:"candidate"|"limited";
 paths:EvidencePath[];supportingFactIds:string[];supportingOriginIds:string[];annualAnchorIds:string[];
 natalContextFactIds:string[];supportingMatchIds:string[];
 counterPaths:EvidencePath[];relationGroupIds:string[];limitingReasons:string[];
 strengthLevel:NonNullable<EvidenceBundle["strength"]>["level"];
 interpretation:{opportunityCodes:string[];burdenCodes:string[];effect:"not_determined"};
}
export interface Exclusion {ruleId:TrialRuleId;reason:string;memberIds:string[]}
export interface Coexistence {ruleId:"R20";status:"coexisting"|"unresolved";opportunityFindingId:CompositeRuleId;burdenFindingId:CompositeRuleId;opportunityCodes:string[];burdenCodes:string[];annualAnchorIds:string[];independentCarrierIds:string[];reason:string}
export interface FindingConflict {ruleId:"R22";findingIds:CompositeRuleId[];kind:"shared_ancestry"|"opposing_directions"|"independent";status:"unresolved"|"coexisting";sharedCarrierIds:string[];reason:string}
export interface InterpretationResult {
 schemaVersion:"UNLOG_INTERPRETATION_V1";mode:"isolated_trial";evidenceSchemaVersion:EvidenceBundle["schemaVersion"];calculationBaseCommit:string;rulebookVersion:string;targetYear:number;
 verification:{userTrialApproved:true;documentaryStatus:"prior_review_not_independently_reverified";expertVerified:false;predictionValidated:false};
 trialRuleIds:readonly TrialRuleId[];appliedRuleIds:TrialRuleId[];structuralRuleIds:EvidenceBundle["structuralRuleIds"];
 natal:NatalAnalysis;temporal:TemporalAnalysis;findings:Finding[];opportunityFindingIds:CompositeRuleId[];burdenFindingIds:CompositeRuleId[];
 coexistence:Coexistence[];conflicts:FindingConflict[];primary:{status:DecisionStatus;findingIds:CompositeRuleId[];secondaryFindingIds:CompositeRuleId[];reason:string};
 exclusions:Exclusion[];usedFactIds:string[];usedOriginIds:string[];unusedFactIds:string[];
 missingEvidence:EvidenceIssue[];invalidEvidence:EvidenceIssue[];ambiguousEvidence:EvidenceIssue[];limitations:string[];unresolved:string[];
}
