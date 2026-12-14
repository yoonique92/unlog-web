import { getSaju } from "../saju";
import { evaluateCanonicalRelations } from "../saju/canonicalRelationEvaluator";
import { analyzeWithFrozenCandidateDAnalysis } from "../myeongri/strengthCandidateD";
import { getElementEffect } from "../myeongri/elements";
import { STEM_ELEMENT, BRANCH_ELEMENT } from "../saju/normalize";
import { getTenGodForStem } from "../tenGodUtils";
import type { FiveElement, PillarPosition } from "../saju/types";
import type { YearlyCalculationProfile, YearlyCalculationSnapshot, YearlyInterpretationSignal } from "./types";

export type Family = "peer" | "output" | "wealth" | "officer" | "resource";
const FAMILY: Record<string,Family> = { 비견:"peer", 겁재:"peer", 식신:"output", 상관:"output", 편재:"wealth", 정재:"wealth", 편관:"officer", 정관:"officer", 편인:"resource", 정인:"resource" };
export const familyOf = (name: string) => FAMILY[name];
const POSITIONS: PillarPosition[] = ["year","month","day","hour"];
const EFFECT_FAMILY: Record<string,Family> = {same:"peer",resource:"resource",drain:"output",wealth:"wealth",control:"officer"};
export function buildYearlyPreviewEvidence(profile:YearlyCalculationProfile,snapshot:YearlyCalculationSnapshot,signals:readonly YearlyInterpretationSignal[]) {
 const result=getSaju(profile.birthDate,String(profile.birthHour),String(profile.birthMinute),profile.calendarType,profile.gender,profile.birthTimeUnknown);
 const natal=result.normalizedSaju;
 const visible=POSITIONS.flatMap(position=>natal.pillars[position]&&!(profile.birthTimeUnknown&&position==="hour")?[natal.pillars[position]!]:[]);
 const elements:Record<FiveElement,number>={wood:0,fire:0,earth:0,metal:0,water:0};
 for(const p of visible){elements[p.stemElement]++;elements[p.branchElement]++;}
 const tenGods=natal.tenGods.filter(t=>!(profile.birthTimeUnknown&&t.pillar==="hour")&&!(t.pillar==="day"&&t.target==="stem"));
 const hidden=natal.hiddenStems.filter(h=>!(profile.birthTimeUnknown&&h.pillar==="hour"));
 const counts:Record<Family,number>={peer:0,output:0,wealth:0,officer:0,resource:0};
 for(const t of tenGods){const f=familyOf(t.name);if(f)counts[f]++;}
 // Reuse canonical relation tables, with explicit visible-member keys.
 // No new relation formula or transformation/auspiciousness assumptions.
 const stems=visible.map(p=>({key:"natal."+p.position,symbol:p.stem}));
 const branches=visible.map(p=>({key:"natal."+p.position,symbol:p.branch}));
 const flatten=(x:ReturnType<typeof evaluateCanonicalRelations<string>>)=>[...x.combinations,...x.clashes,...x.punishments,...x.harms,...x.breaks];
 const natalRelations=flatten(evaluateCanonicalRelations({stems,branches}));
 const annual=snapshot.timing.annual,daeun=snapshot.timing.targetDaeun;
 const transits=flatten(evaluateCanonicalRelations({stems:[...stems,{key:"annual",symbol:annual.stem},...(daeun?[{key:"daeun",symbol:daeun.stem}]:[])],branches:[...branches,{key:"annual",symbol:annual.branch},...(daeun?[{key:"daeun",symbol:daeun.branch}]:[])]})).filter(x=>x.memberKeys.includes("annual"));
 const strength=analyzeWithFrozenCandidateDAnalysis(natal);
 const annualFamilies=[familyOf(annual.stemTenGod),familyOf(annual.branchTenGod)].filter(Boolean);
 const daeunFamilies=daeun?[familyOf(daeun.stemTenGod),familyOf(daeun.branchTenGod)].filter(Boolean):[];
 const monthFamily=EFFECT_FAMILY[getElementEffect(natal.dayMaster.element,natal.pillars.month.branchElement)];
 const annualElements=[STEM_ELEMENT[annual.stem],BRANCH_ELEMENT[annual.branch]].filter(Boolean);
 const activeHidden=hidden.filter(h=>annualElements.includes(h.element)).map(h=>({...h,family:familyOf(getTenGodForStem(natal.dayMaster.stem,h.stem))}));
 const annualNatal=transits.filter(t=>t.memberKeys.some(k=>k.startsWith("natal.")));
 const at=(position:PillarPosition)=>annualNatal.filter(t=>t.memberKeys.includes("natal."+position)&&t.elementType==="branch");
 const tension=(xs:typeof transits)=>xs.some(t=>t.kind==="clash"||t.kind==="punishment"||t.kind==="harm"||t.kind==="break");
 const connection=(xs:typeof transits)=>xs.some(t=>t.kind==="combination");
 const phase=signals.find(s=>s.id.startsWith("annual-stage-"))?.activityPhase;
 return {year:snapshot.targetYear,pillars:visible.map(p=>({position:p.position,stem:p.stem,branch:p.branch})),dayMaster:natal.dayMaster,season:natal.seasonal,visibleElements:elements,tenGods,hidden,counts,monthFamily,activeHidden,natalRelations,transits,annual,daeun,annualFamilies,daeunFamilies,phase,strength:{score:strength.score,level:strength.level,monthCommand:strength.totals.monthCommand,roots:strength.totals.roots},monthTension:tension(at("month")),dayTension:tension(at("day")),dayConnection:connection(at("day")),monthConnection:connection(at("month")),annualDaeunTension:tension(transits.filter(t=>t.memberKeys.includes("daeun"))),annualDaeunConnection:connection(transits.filter(t=>t.memberKeys.includes("daeun"))),sourceSignalIds:signals.filter(s=>s.id.startsWith("annual-")||s.id.startsWith("daeun-")).map(s=>s.id)};
}
export type PreviewEvidence=ReturnType<typeof buildYearlyPreviewEvidence>;
