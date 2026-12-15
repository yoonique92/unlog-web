// Structure only. No semantic rules can be activated in Phase 1A.
export const STRUCTURAL_RULE_IDS = Object.freeze(["R01","R02","R03","R04","R05","R06","R07","R08","R11","R12","R13","R19","R22","R23"] as const);
export type StructuralRuleId = typeof STRUCTURAL_RULE_IDS[number];
export const ACTIVE_SEMANTIC_RULE_IDS = Object.freeze([] as const);
