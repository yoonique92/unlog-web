import type { NarrativePlan, ScenePermission } from "./narrativePlanTypes";
import type { FortuneVoiceIssue } from "../fortuneCopy/voiceValidation";

export interface CopyTrace {
  annualRoleClauses?:import("./annualRolePreview").AnnualRoleClause[];
  text: string;
  paragraph: 0 | 1 | 2;
  role: "title_summary" | "annual_flow" | "qualification" | "synthesis";
  expressionIds: string[];
  meaningIds: string[];
  /** New preview trace: distinguish delivered meanings from closing/title references. */
  deliveryMeaningIds?: string[];
  /** Actual authored clause ownership; not a claim of qualitative certification. */
  previewClauses?: { text:string; meaningIds:string[]; codes:import("./judgmentCriteriaTypes").ClaimCode[] }[];
  claimIds: string[];
  groupIds: string[];
  unitIds: string[];
  directPathIds: string[];
  directFactIds: string[];
  backgroundFactIds: string[];
  relatedMatchFactIds: string[];
  counterFactIds: string[];
  originIds: string[];
  evidenceMentionOwnerOriginIds: string[];
  contextMentionOwnerOriginIds: string[];
  // Trace references, not assertions that every source fact was named in prose.
  directConnectionIds: string[];
  scenes: ScenePermission[];
}
export interface CopyResult {
  version: "UNLOG_COPY_RESULT_V1";
  source: { narrativeVersion: NarrativePlan["version"]; semanticVersion: NarrativePlan["source"]["semanticVersion"]; year: number; state: NarrativePlan["state"]; ranking: NarrativePlan["source"]["ranking"] };
  status: "generated" | "needs_review" | "limited" | "blocked" | "invalid_plan";
  wordingDetail: "standard" | "concise" | "explained";
  title: string | null;
  body: string | null;
  paragraphs: string[];
  characters: { title: number; body: number };
  traces: CopyTrace[];
  appliedScenes: ScenePermission[];
  omittedScenes: { scene: ScenePermission; reason: "no_contextual_scene" | "duplicate_axis_or_scene" | "not_used_at_qualification_scope" | "publication_budget" }[];
  integrated: { expressionIds: string[]; meaningIds: string[]; scope: "shared_wording_only" | "same_path_perspectives" }[];
  omissions: NarrativePlan["omissions"];
  excluded: NarrativePlan["excluded"];
  unexpressedMeaningIds: string[];
  allowedClaimIds: string[];
  prohibitedClaims: readonly string[];
  limitations: string[];
  unresolved: string[];
  validation: {
    readingVersion: string;
    voiceAuthority: string;
    errors: string[];
    voiceIssues: FortuneVoiceIssue[];
    qualitativeReview: "required_not_certified";
  };
  reasons: string[];
}

/** Phase 1D B publication result. Full-scope reference output remains V1;
 * the new scope has its own contract version and never edits NarrativePlan. */
export interface PreviewCopyResult extends CopyResult {
  previewScope: import("./previewScope").FreePreviewScope;
}


