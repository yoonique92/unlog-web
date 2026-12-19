import type { InterpretationResult, EvidencePath, CompositeRuleId } from "./interpretationTypes";
import type { ClaimCode, ClaimReference, CriterionId, QualifiedClaim, SemanticJudgment, J01EvidenceScope } from "./judgmentCriteriaTypes";
import type { LoveSituationKey, CareerSituationKey } from "../yearlyReadingContext";

export type NarrativeContext = { love?: LoveSituationKey; career?: CareerSituationKey };
export type MeaningRole = "annual_subject" | "specific_perspective" | "natal_condition" | "annual_transition" | "long_term_mediation" | "opposing_direction";
export type PlanPerspective = "opportunity" | "burden";
export interface PathTrace {
  id: string;
  path: EvidencePath;
  findingReferences: ClaimReference[];
  // Same physical path can be referenced in distinct scopes. Never infer an effect from it.
  scopes: ("direct_annual" | "background_analogue" | "counter_direction" | "direct_connection")[];
}
export interface MeaningBinding {
  id: string;
  groupId: string;
  unitId: string;
  criterion: CriterionId;
  code: ClaimCode;
  role: MeaningRole;
  claimIds: string[];
  directPathIds: string[];
  // Retain per-claim scope. In particular never promote J01 conditions or J03 analogues to direct evidence.
  provenance: {
    claimId: string;
    source: QualifiedClaim["source"];
    directPathIds: string[];
    originalClaimMemberIds: string[];
    originalClaimFactIds: string[];
    originalClaimOriginIds: string[];
    matchIds: string[];
    relationGroupIds: string[];
    j01Evidence?: J01EvidenceScope;
    annualInteractions: {
      pathId: string;
      ruleId: CompositeRuleId;
      pathKey: string;
      tags: SemanticJudgment["annualInteraction"][number]["tags"];
      backgroundPathIds: string[];
      counterPathIds: string[];
    }[];
    limitations: string[];
  }[];
  // Only previously authorized facet polarities; each remains scoped to its actual paths.
  perspectives: { kind: PlanPerspective; ruleId: CompositeRuleId; pathIds: string[] }[];
  // Direct shared path with an annual subject, not a newly decided causal link.
  qualifies: { meaningId: string; sharedPathIds: string[] }[];
  effect: "not_determined";
  limitations: string[];
}
export interface ExpressionTask {
  id: string;
  code: ClaimCode;
  role: MeaningRole;
  bindingIds: string[];
  // A shared description may be expressed once; distinct scopes must never be
  // represented as connected, identical effects or a single merged judgment.
  mode: "one_scope" | "shared_wording_separate_scopes";
  delivery: "annual_subject" | "adjunct_not_separate_claim";
  directFactIds: string[];
  backgroundFactIds: string[];
  relatedMatchFactIds: string[];
  counterFactIds: string[];
  evidenceMentionOriginIds: string[];
  contextMentionOriginIds: string[];
}
export interface UnitStory {
  unitId: string;
  annualAnchorIds: string[];
  subjectMeaningIds: string[];
  qualificationMeaningIds: string[];
  transitionMeaningIds: string[];
  supportingClaimIds: string[];
  // Separate expression sequence from semantic status. Pair only views on
  // the same actual rule path; other views remain additive, never causal.
  flowSteps: { kind: "same_path_opportunity_and_burden" | "independent_subject" | "path_bound_annual_transition"; meaningIds: string[]; pathIds: string[] }[];
  perspectives: {
    opportunityMeaningIds: string[];
    burdenMeaningIds: string[];
    samePathPairs: { opportunityMeaningId: string; burdenMeaningId: string; pathIds: string[] }[];
    relationship: "same_path_perspectives" | "coexisting_no_causal_link" | "one_perspective" | "none";
  };
}
export interface StoryGroup {
  groupId: string;
  kind: "single" | "composite";
  units: UnitStory[];
  connectionIds: string[];
  mode: "direct_edges_only" | "standalone";
  // Semantic status comes exclusively from the source; order is not priority.
  reason: SemanticJudgment["coreJudgment"]["groups"][number]["reason"];
}
export interface ConnectionTrace {
  id: string;
  edge: EvidencePath["edges"][number];
  bindings: { connectionId: string; unitIds: [string,string]; pathId: string; factIds: string[]; originIds: string[] }[];
  effect: "not_determined";
}
export type SceneAxis = "requirements" | "learning_and_support" | "activity_and_output" | "time_and_effort" | "resource_commitment" | "shared_allocation" | "independent_activity_with_support";
export interface ScenePermission {
  meaningId: string;
  axis: SceneAxis;
  genericScene: string;
  context?: { dimension: "career" | "love"; key: CareerSituationKey | LoveSituationKey; scene: string };
  mode: "illustrative_only_not_event";
}
export interface NarrativePlan {
  annualRolePreview?:import("./annualRolePreview").AnnualRolePreview;
  version: "UNLOG_NARRATIVE_PLAN_V1";
  contentKind: "free_yearly";
  source: {
    interpretationVersion: InterpretationResult["schemaVersion"];
    semanticVersion: SemanticJudgment["version"];
    year: number;
    calculationBaseCommit: string;
    rulebookVersion: string;
    status: SemanticJudgment["coreJudgment"]["status"];
    reason: string;
    ranking: SemanticJudgment["ranking"];
  };
  state: SemanticJudgment["coreJudgment"]["status"];
  policy: {
    readingVersion: string;
    voiceAuthority: "UNLOG_FORTUNE_VOICE_POLICY";
    voiceContentKind: "yearly_section";
    headlineCharacters: readonly [number,number];
    bodyCharacters: readonly [number,number];
    paragraphs: 2;
    scope: string;
    interpretationPercent: 90;
    advicePercent: 10;
    advice: "optional_only_directly_grounded_no_specific_response_plan";
    finalSentence: "restate_existing_meaning_no_new_topic";
    expressionOrderIsPriority: false;
    uncertainty: "conditional_not_prediction";
  };
  // Whole natal background remains diagnostic/contextual; it is not a new annual claim.
  natalBackground: SemanticJudgment["natalInterpretation"];
  groups: StoryGroup[];
  meanings: MeaningBinding[];
  expressions: ExpressionTask[];
  pathLedger: PathTrace[];
  connections: ConnectionTrace[];
  originLedger: { originId: string; mentionOwnerExpressionId: string; mentionScope: "direct" | "context"; referencedByExpressionIds: string[] }[];
  titleIntent: null | {
    mode: "summarize_single" | "summarize_connected" | "summarize_parallel_without_rank";
    groups: { groupId: string; subjectMeaningIds: string[]; qualificationMeaningIds: string[]; transitionMeaningIds: string[] }[];
    // Title alludes to the same meanings, never repeats evidence explanations.
    newMeaningAllowed: false;
  };
  body: null | {
    paragraphs: [
      { role: "annual_flow"; expressionIds: string[]; groupIds: string[]; connectionTraceIds: string[];
        beats: { groupId: string; unitIds: string[]; connectionIds: string[]; mode: "direct_edges_only" | "standalone" }[] },
      { role: "context_change_and_synthesis"; expressionIds: string[]; sceneMeaningIds: string[]; closingGroupIds: string[]; closingMeaningIds: string[];
        beats: { groupId: string; qualificationMeaningIds: string[]; sceneMeaningIds: string[] }[] }
    ];
    arrangement: "single_thread" | "connected_threads_direct_edges_only" | "parallel_threads_no_priority";
    compression: "express_each_task_once_combine_only_shared_wording_keep_scope_qualifiers";
    detailedPathEnumeration: "reference_only_not_required_in_prose";
    evidenceNarration: "mention_origin_once_reuse_qualifiers_without_repeating_evidence";
    sceneNarration: "one_illustrative_scene_per_shared_axis_where_relevant";
    closingAddsNewMeaning: false;
  };
  scenes: ScenePermission[];
  allowedClaimIds: string[];
  prohibitedClaims: readonly string[];
  limitations: string[];
  unresolved: string[];
  excluded: { claimId: string; reason: "not_authorized" | "source_restricted" }[];
  omissions: { bindingId: string; claimIds: string[]; reason: "repeat_meaning_within_unit_full_provenance_retained" | "shared_wording_only_distinct_scopes_retained" }[];
}

