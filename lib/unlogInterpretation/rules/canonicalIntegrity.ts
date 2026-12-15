import type { HiddenStemRole, NormalizedSaju } from "../../saju/types";

// Validation reference from all 12 branches in the locked Canonical engine
// observations (ssaju 0.2.0; Phase 1A artifact 16828432033).
// CI independently compares every entry to the unchanged engine.
// Never use this reference to fill in missing evidence.
export const CANONICAL_HIDDEN_STEMS: Readonly<Record<string, Readonly<Partial<Record<HiddenStemRole,string>>>>> = Object.freeze({
  子:{main:"癸"}, 丑:{main:"己",middle:"辛",residual:"癸"},
  寅:{main:"甲",middle:"丙",residual:"戊"}, 卯:{main:"乙"},
  辰:{main:"戊",middle:"癸",residual:"乙"}, 巳:{main:"丙",middle:"庚",residual:"戊"},
  午:{main:"丁",middle:"己"}, 未:{main:"己",middle:"乙",residual:"丁"},
  申:{main:"庚",middle:"壬",residual:"戊"}, 酉:{main:"辛"},
  戌:{main:"戊",middle:"丁",residual:"辛"}, 亥:{main:"壬",middle:"甲"},
});
export const HIDDEN_ROLES: readonly HiddenStemRole[] = ["main","middle","residual"];
// Existing normalizeSaju branch groups, not a new climate policy.
export function canonicalSeason(branch:string):NormalizedSaju["seasonal"]["season"]|null {
  if(["寅","卯","辰"].includes(branch)) return "spring";
  if(["巳","午","未"].includes(branch)) return "summer";
  if(["申","酉","戌"].includes(branch)) return "autumn";
  if(["亥","子","丑"].includes(branch)) return "winter";
  return null;
}
