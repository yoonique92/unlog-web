import type {EvidencePath,CompositeRuleId,TrialRuleId,JudgmentUnit} from "./interpretationTypes";
import type {EvidenceBundle,EvidenceMatch} from "./types";
import type {ElementEffect} from "../myeongri/elements";
export type CriterionId="J01"|"J02"|"J03"|"J04";
export type ClaimCode=
 "rooted_support_with_activity_resource_path"|"support_and_drain_control_context"|"support_under_control_or_drain_context"|"support_with_control_direction"|
 "established_knowledge_support"|"selective_knowledge_support"|"similar_role_independent_share"|"shared_resource_allocation_perspective"|"creation_completion_activity"|"expression_improvement_activity"|
 "existing_structure_reconnected"|"daeun_mediated"|"annual_connection_added"|"annual_counter_direction"|
 "resource_commitment_and_capacity"|"support_path_for_external_requirements"|"external_requirements"|"activity_to_resource_path"|"output_consumption"|"shared_resource_allocation"|"support_and_peer_basis";
export interface ClaimReference {findingId:CompositeRuleId;pathKey:string}
/** J01 only: the top-level member/fact/origin IDs are actual referenced path evidence.
 * Global natal context, conditions, linked matches and opposing directions have distinct scopes. */
export interface J01EvidenceScope {
 backgroundRef:"natalInterpretation";
 conditionMemberIds:string[];conditionFactIds:string[];conditionMatchIds:string[];
 relatedMatchFactIds:string[];relatedMatchOriginIds:string[];
 counterPaths:EvidencePath[];
 backgroundRelationGroupIds:string[];
}
export interface QualifiedClaim {
 id:string;criterion:CriterionId;code:ClaimCode;unitId:string;ruleIds:TrialRuleId[];
 memberIds:string[];factIds:string[];originIds:string[];matchIds:string[];relationGroupIds:string[];
 pathReferences:ClaimReference[];source:"approved_conditional_product_policy"|"existing_rule";
 status:"conditional"|"limited";effect:"not_determined";limitations:string[];
 j01Evidence?:J01EvidenceScope;
}
export interface NatalInterpretation {
 strengthLevel:NonNullable<EvidenceBundle["strength"]>["level"]|null;monthDirection:ElementEffect|null;monthMemberId:string|null;
 exactDayRootIds:string[];sameElementDaySupportIds:string[];exposureIds:string[];supportMemberIds:string[];drainControlMemberIds:string[];
 status:"known"|"limited";factIds:string[];effect:"not_determined";
}
export interface AnnualInteraction {
 unitId:string;ruleId:CompositeRuleId;pathKey:string;memberIds:string[];annualAnchorIds:string[];factIds:string[];originIds:string[];
 tags:("existing_structure_reconnected"|"daeun_mediated"|"annual_connection_added"|"annual_counter_direction")[];
 backgroundAnalogues:EvidencePath[];counterPaths:EvidencePath[];effect:"not_determined";
}
export interface JudgmentConnection {
 id:string;kind:"annual_control_tension";unitIds:[string,string];edge:EvidencePath["edges"][number];factIds:string[];originIds:string[];memberIds:string[];path:EvidencePath;effect:"not_determined";
}
export interface CoreGroup {
 id:string;unitIds:string[];claimIds:string[];connectionIds:string[];kind:"single"|"composite";reason:"one_eligible_unit"|"explicit_connected_annual_directions";
}
export interface SemanticJudgment {
 version:"UNLOG_SEMANTIC_JUDGMENT_V1";criteria:readonly CriterionId[];
 natalInterpretation:NatalInterpretation;annualInteraction:AnnualInteraction[];
 claims:QualifiedClaim[];coreJudgment:{status:"single"|"composite"|"parallel"|"limited"|"blocked";groups:CoreGroup[];reason:string};
 supportingJudgments:{unitId:string;claimIds:string[];reason:"conditional_context_not_separate_rank"}[];
 judgmentConnections:JudgmentConnection[];ranking:"not_established"|"only_eligible_unit"|"none";
 allowedClaims:string[];prohibitedClaims:readonly string[];limitations:string[];
}
