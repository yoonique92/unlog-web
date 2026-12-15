import type { NormalizedSaju, FiveElement, HiddenStemRole, PillarPosition, DaeunPeriod, SeyunPeriod } from "../saju/types";
import type { CandidateDStrengthAnalysis } from "../myeongri/strengthCandidateD";
import type { ElementEffect } from "../myeongri/elements";
import type { CanonicalEvaluatedRelation } from "../saju/canonicalRelationEvaluator";
import type { YearlyCalculationSnapshot, YearlyInterpretationFacts, YearlyInterpretationSignal } from "../yearly/types";
import type { StructuralRuleId } from "./rules/registry";

export interface EvidenceInput {
  // Supply target-year canonical normalized data and its corresponding snapshot.
  normalized: NormalizedSaju;
  snapshot: Pick<YearlyCalculationSnapshot,"targetYear"|"timing"> & {natal?:Pick<YearlyCalculationSnapshot["natal"],"pillars"|"dayMaster">};
  facts?: YearlyInterpretationFacts;
  signals?: readonly YearlyInterpretationSignal[];
}
export type EvidenceScope = "natal"|"daeun"|"annual";
export interface EvidenceMember {
  id:string; originId:string; sourceField:string; scope:EvidenceScope;
  position?:PillarPosition; kind:"stem"|"branch"|"hidden"; symbol:string;
  element:FiveElement; role?:HiddenStemRole; tenGod:string|null;
}
export interface EvidenceFact {
  id:string; sourceField:string; memberIds:string[]; originIds:string[];
  ruleIds:StructuralRuleId[]; status:"known"|"unknown"|"invalid"|"ambiguous";
  sourceSignalIds:string[]; value:string|number|boolean|null;
}
export interface EvidenceMatch {
  id:string; memberIds:[string,string]; originIds:string[];
  kind:"same_stem_root"|"same_element_support"|"exact_stem_exposure";
}
export interface EvidenceEdge {from:string;to:string;effect:ElementEffect;originIds:string[]}
export interface RelationObservation {
  scope:"natal"|"natal_daeun"|"natal_annual"|"all";
  canonical:CanonicalEvaluatedRelation<string>;
}
export interface RelationEvidence {
  id:string; originIds:string[]; name:CanonicalEvaluatedRelation["name"];
  kind:CanonicalEvaluatedRelation["kind"]; elementType:CanonicalEvaluatedRelation["elementType"];
  status:"known"|"ambiguous_membership";
  // Candidates are not proven participating positions for an ambiguous group.
  candidateMemberIds:string[]; confirmedMemberIds:string[];
  observations:RelationObservation[];
  pairOrGroupOriginId:string; overlappingGroupIds:string[];
}
export interface EvidenceIssue {field:string;code:string}
export interface SignalAlias {
  signalId:string;section:string;source:string;value:string;factId:string|null;
  status:"linked"|"not_in_phase_1a"|"unresolved";
}
export interface EvidenceBundle {
  schemaVersion:"UNLOG_EVIDENCE_V1";calculationBaseCommit:string;rulebookVersion:"1.0.0";
  strengthVersion:"D_FROZEN_V1";targetYear:number;structuralRuleIds:readonly StructuralRuleId[];
  activeSemanticRuleIds:readonly never[];members:EvidenceMember[];facts:EvidenceFact[];
  natal:{birthTimeUnknown:boolean;dayMaster:NormalizedSaju["dayMaster"]|null;season:NormalizedSaju["seasonal"]|null;visibleElements:Record<FiveElement,number>};
  temporal:{targetDaeun:DaeunPeriod|null;annual:SeyunPeriod|null};
  strength:CandidateDStrengthAnalysis|null;elementEdges:EvidenceEdge[];
  rootMatches:EvidenceMatch[];exposureMatches:EvidenceMatch[];relations:RelationEvidence[];
  sourceSignalAliases:SignalAlias[];missingEvidence:EvidenceIssue[];invalidEvidence:EvidenceIssue[];
  ambiguousEvidence:EvidenceIssue[];limitations:string[];
}
