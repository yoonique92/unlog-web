import {getSaju} from "../../saju";
import {calculateSajuWithBoundaryPolicies} from "../../saju/policyAdapter";
import {getTenGodForStem,getTenGodForBranch} from "../../tenGodUtils";
import {analyzeWithFrozenCandidateDAnalysis} from "../../myeongri/strengthCandidateD";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "../../yearly/buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "../../yearly/buildYearlyInterpretationSignals";
import {buildMonthlyCalendarSlots} from "../../yearly/buildMonthlyCompositeFacts";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import type {YearlyCalculationProfile} from "../../yearly/types";
import type {NormalizedSaju,HiddenStemRole} from "../../saju/types";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {POSITIONS,stemElement,branchElement,stemYinYang,branchYinYang} from "../rules/constraints";
import type {EvidenceInput,EvidenceBundle} from "../types";
import fixture from "./golden-structural-fixture.json";
import {CANONICAL_HIDDEN_STEMS,HIDDEN_ROLES} from "../rules/canonicalIntegrity";
import observedBaseline from "./golden-phase1a-observed-baseline.json";

export function original(profile:YearlyCalculationProfile,targetYear:number):EvidenceInput{
 const normalized=calculateSajuWithBoundaryPolicies({birthDate:profile.birthDate,birthHour:profile.birthHour,birthMinute:profile.birthMinute,birthTimeUnknown:profile.birthTimeUnknown,calendar:profile.calendarType,gender:profile.gender,targetYear}).normalized;
 const snapshot=buildYearlyCalculationSnapshot({profile,targetYear});
 const facts=buildYearlyInterpretationFacts({snapshot});
 const s=buildYearlyInterpretationSignals(facts);
 return {normalized,snapshot,facts,signals:[...s.overall,...s.career,...s.money,...s.love,...s.condition]};
}
export function syntheticInput(row:typeof fixture.synthetic[number]):EvidenceInput{
 const pillars=Object.fromEntries(row.pillars.map((v,i)=>[POSITIONS[i],{position:POSITIONS[i],stem:v[0],branch:v[1],stemKorean:"",branchKorean:"",stemElement:stemElement(v[0]),branchElement:branchElement(v[1]),stemYinYang:stemYinYang(v[0]),branchYinYang:branchYinYang(v[1])}])) as NormalizedSaju["pillars"];
 const day=pillars.day,dm=day.stem;
 const hiddenStems=row.hidden.flatMap((v,i)=>[...v].map((stem,j)=>({pillar:POSITIONS[i],branch:row.pillars[i][1],stem,element:stemElement(stem),role:(["main","middle","residual"] as HiddenStemRole[])[j]})));
 const makePeriod=(v:string)=>({stem:v[0],branch:v[1],ganzhi:v,stemTenGod:getTenGodForStem(dm,v[0]),branchTenGod:getTenGodForBranch(dm,v[1]),stage12:""});
 // This interval is only a controlled test fixture, never a birth-date-derived assertion.
 const targetDaeun={...makePeriod(row.daeun),startYear:row.targetYear,startAge:20,endAge:29};
 const annual={...makePeriod(row.annual),year:row.targetYear};
 const branch=pillars.month.branch;
 const seasonal:NormalizedSaju["seasonal"]={monthBranch:branch,season:"寅卯辰".includes(branch)?"spring":"巳午未".includes(branch)?"summer":"申酉戌".includes(branch)?"autumn":"winter"};
 const normalized:NormalizedSaju={
  birth:{solarDate:"synthetic",inputDate:"synthetic",calendar:"solar",gender:"female",timezone:"Asia/Seoul",birthTimeUnknown:row.pillars.length===3},
  pillars,dayMaster:{stem:dm,element:day.stemElement,yinYang:day.stemYinYang},hiddenStems,
  tenGods:Object.values(pillars).flatMap(p=>[{pillar:p.position,target:"stem" as const,name:getTenGodForStem(dm,p.stem)},{pillar:p.position,target:"branch" as const,name:getTenGodForBranch(dm,p.branch)}]),
  twelveStages:[],elementDistribution:{wood:0,fire:0,earth:0,metal:0,water:0},
  relations:{combinations:[],clashes:[],punishments:[],harms:[],breaks:[]},relationSals:[],
  daeun:[targetDaeun],daeunMeta:{direction:"forward",startAge:20,startAgePrecise:20},seyun:[annual],wolun:[],seasonal,
 };
 return {normalized,snapshot:{targetYear:row.targetYear,timing:{targetDaeun,annual,monthly:[]}}};
}

export {fixture};
export function canonicalSynthetic(row:typeof fixture.synthetic[number]):EvidenceInput{
 const input=syntheticInput(row);
 input.normalized.hiddenStems=Object.values(input.normalized.pillars).flatMap(p=>HIDDEN_ROLES.flatMap(role=>{
  const stem=CANONICAL_HIDDEN_STEMS[p.branch][role];
  return stem?[{pillar:p.position,branch:p.branch,stem,element:stemElement(stem),role}]:[];
 }));
 return input;
}
