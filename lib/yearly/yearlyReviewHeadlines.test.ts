import { describe, expect, it } from "vitest";
import { buildYearlyResultReviewPaid, type YearlyResultReviewInput } from "./buildYearlyResultReview";
import { buildYearlyCalculationSnapshot } from "./buildYearlyCalculationSnapshot";
import { buildYearlyInterpretationFacts } from "./buildYearlyInterpretationFacts";
import { buildYearlyInterpretationSignals } from "./buildYearlyInterpretationSignals";
import { buildYearlyLoveCopy } from "./buildYearlyLoveCopy";
import { buildYearlyCareerCopy } from "./buildYearlyCareerCopy";
import { buildYearlyMoneyCopy } from "./buildYearlyMoneyCopy";
import { buildYearlyConditionCopy } from "./buildYearlyConditionCopy";
import { refineYearlyReviewHeadline } from "./yearlyReviewHeadlines";
import { LOVE_CONTEXT_COPY_REGISTRY } from "./interpretationCopy/love";
import { CAREER_CONTEXT_COPY_REGISTRY } from "./interpretationCopy/career";
import { MONEY_COMBINATION_RULES,selectMoneyCombination } from "./interpretationCopy/money";
import { CONDITION_COMBINATION_RULES,selectConditionCombination } from "./interpretationCopy/condition";
import { LOVE_SITUATIONS,CAREER_SITUATIONS } from "../yearlyReadingContext";
const input:YearlyResultReviewInput={profile:{birthDate:"2000-01-15",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"},targetYear:2027,love:"married",career:"career_transition"};
describe("review-only field title changes",()=>{
 it("covers every existing title rule including fallback without changing its body",()=>{
  const groups={love:Object.values(LOVE_CONTEXT_COPY_REGISTRY).flatMap(x=>Object.values(x.headlines)),career:Object.values(CAREER_CONTEXT_COPY_REGISTRY).flatMap(x=>Object.values(x.headlines)),money:[...MONEY_COMBINATION_RULES.map(x=>x.headline),selectMoneyCombination([]).headline],condition:[...CONDITION_COMBINATION_RULES.map(x=>x.headline),selectConditionCombination([]).headline]};
  let count=0;
  for(const [section,values] of Object.entries(groups))for(const headline of values){const before={section:section as keyof typeof groups,headline,body:"unchanged",tip:"unchanged",sourceSignalIds:["unchanged"]};const after=refineYearlyReviewHeadline(before);expect(after.headline).not.toBe(headline);expect(after.headline.length,after.headline).toBeGreaterThanOrEqual(20);expect(after.headline.length,after.headline).toBeLessThanOrEqual(30);expect({...after,headline}).toEqual(before);count++;}
  expect(count).toBe(91);console.log("ALL TITLE RULES PASS",count);
 });
 it("preserves all existing body, tip, context and evidence across charts and years",()=>{
 const profiles=[input.profile,{...input.profile,birthDate:"1991-06-22"},{...input.profile,birthDate:"1995-09-18",gender:"male" as const},{...input.profile,birthDate:"2001-01-15",birthTimeUnknown:true,birthHour:12},{...input.profile,birthDate:"1985-07-06",calendarType:"lunar" as const}];
 const variants=[new Set<string>(),new Set<string>(),new Set<string>(),new Set<string>()];let count=0;
 for(const profile of profiles)for(const targetYear of [2025,2026,2027,2028,2029,2030]){
 const signals=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot:buildYearlyCalculationSnapshot({profile,targetYear})}));
 for(let i=0;i<7;i++){
 const love=LOVE_SITUATIONS[i].key,career=CAREER_SITUATIONS[i].key;
 const originals=[buildYearlyLoveCopy({signals:signals.love,love}),buildYearlyMoneyCopy(signals.money),buildYearlyCareerCopy({signals:signals.career,career}),buildYearlyConditionCopy(signals.condition)];
 const actual=buildYearlyResultReviewPaid({profile,targetYear,love,career});
 expect(actual.sections.map(s=>s.label)).toEqual(["애정운","금전운","직업운","건강운","대인운","학업운"]);
 for(let j=0;j<4;j++){const next=actual.sections[j].copy!;expect({...next,headline:originals[j].headline}).toEqual(originals[j]);expect(next.headline).not.toBe(originals[j].headline);variants[j].add(next.headline);}
 expect(actual.sections.slice(4).every(s=>s.copy!==null)).toBe(true);expect(actual.monthly).toHaveLength(12);count++;
 }
 }
 expect(variants.every(x=>x.size>1)).toBe(true);
 console.log("FIELD TITLE MATRIX PASS",JSON.stringify({count,profiles:5,years:6,variants:variants.map(x=>x.size),bodyTipEvidenceExact:true}));
 const s=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot:buildYearlyCalculationSnapshot({profile:input.profile,targetYear:input.targetYear})}));
 const originals=[buildYearlyLoveCopy({signals:s.love,love:input.love}),buildYearlyMoneyCopy(s.money),buildYearlyCareerCopy({signals:s.career,career:input.career}),buildYearlyConditionCopy(s.condition)];
 const next=buildYearlyResultReviewPaid(input);
 console.log("FIELD TITLE COMPARISON",JSON.stringify(next.sections.map((x,i)=>({label:x.label,before:originals[i]?.headline??null,after:x.copy?.headline??null}))));
 });
});
