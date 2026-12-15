import type { EvidenceInput, EvidenceIssue } from "../types";
import { containsTargetYear,equalPeriod,validDaeunInterval,validPeriod } from "./constraints";
export function selectTiming(input:EvidenceInput,missing:EvidenceIssue[],invalid:EvidenceIssue[],ambiguous:EvidenceIssue[]){
 const {normalized,snapshot}=input,year=snapshot.targetYear;
 const annualCandidates=normalized.seyun.filter(p=>p.year===year);
 let annual:EvidenceInput["snapshot"]["timing"]["annual"]|null=snapshot.timing.annual??null;
 if(!annual||!annualCandidates.length){missing.push({field:"snapshot.timing.annual",code:"missing_target_annual"});annual=null;}
 else if(annualCandidates.length!==1){ambiguous.push({field:"normalized.seyun",code:"multiple_target_annual"});annual=null;}
 else if(!Number.isInteger(year)||annual.year!==year||!validPeriod(annual)||!equalPeriod(annual,annualCandidates[0])){invalid.push({field:"snapshot.timing.annual",code:"invalid_or_mismatched_target_annual"});annual=null;}
 const periods=normalized.daeun,candidates=periods.filter(p=>containsTargetYear(p,year));
 let targetDaeun=snapshot.timing.targetDaeun??null;
 if(periods.some(p=>!validDaeunInterval(p))){invalid.push({field:"normalized.daeun",code:"invalid_daeun_interval"});targetDaeun=null;}
 else if(candidates.length>1){ambiguous.push({field:"normalized.daeun",code:"overlapping_target_daeun"});targetDaeun=null;}
 else if(!targetDaeun||!candidates.length){missing.push({field:"snapshot.timing.targetDaeun",code:"missing_target_daeun"});targetDaeun=null;}
 else if(!validPeriod(targetDaeun)||!containsTargetYear(targetDaeun,year)||!equalPeriod(targetDaeun,candidates[0])){invalid.push({field:"snapshot.timing.targetDaeun",code:"invalid_or_mismatched_target_daeun"});targetDaeun=null;}
 return {annual:annual?{...annual}:null,targetDaeun:targetDaeun?{...targetDaeun}:null};
}
