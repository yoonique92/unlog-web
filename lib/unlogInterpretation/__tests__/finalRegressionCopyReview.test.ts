import {it,expect} from "vitest";
import {mkdirSync,writeFileSync} from "node:fs";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "../../yearly/buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "../../yearly/buildYearlyInterpretationSignals";
import {buildYearlyOverallCopy} from "../../yearly/buildYearlyOverallCopy";
import {buildYearlyCareerCopy} from "../../yearly/buildYearlyCareerCopy";
import {buildYearlyLoveCopy} from "../../yearly/buildYearlyLoveCopy";
import {buildYearlyMoneyCopy} from "../../yearly/buildYearlyMoneyCopy";
import {buildYearlyConditionCopy} from "../../yearly/buildYearlyConditionCopy";
import {buildMonthlyCompositeFacts} from "../../yearly/buildMonthlyCompositeFacts";
import {buildMonthlyCompositeSignals} from "../../yearly/buildMonthlyCompositeSignals";
import {buildMonthlyFortuneCopies} from "../../yearly/buildMonthlyFortuneCopy";
import {refineYearlyReviewHeadline} from "../../yearly/yearlyReviewHeadlines";
import {validateFortuneVoice} from "../../fortuneCopy/voiceValidation";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import type {YearlyCalculationProfile} from "../../yearly/types";
const profile:YearlyCalculationProfile={birthDate:"1992-01-14",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"};
const issues=(body:string)=>validateFortuneVoice(body,{contentKind:"yearly_section",checkParagraphTone:true,checkAbstractLanguage:true});
it("reviews legacy raw titles and displayed titles with original provenance and checks the approved overall tone fix",()=>{
 const s=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot:buildYearlyCalculationSnapshot({profile,targetYear:2032})}));
 const paid=[...CAREER_SITUATIONS.map(({key})=>buildYearlyCareerCopy({signals:s.career,career:key})),...LOVE_SITUATIONS.map(({key})=>buildYearlyLoveCopy({signals:s.love,love:key})),buildYearlyMoneyCopy(s.money),buildYearlyConditionCopy(s.condition)];
 const actual=paid.map(copy=>({raw:copy,displayed:refineYearlyReviewHeadline(copy),voice:issues(copy.body),signals:s[copy.section].filter(x=>copy.sourceSignalIds.includes(x.id))}));
 for(const r of actual){
  expect(r.displayed.headline.length).toBeGreaterThanOrEqual(20);expect(r.displayed.headline.length).toBeLessThanOrEqual(30);
  expect(r.displayed.body).toBe(r.raw.body);expect(r.displayed.sourceSignalIds).toEqual(r.raw.sourceSignalIds);
  expect(r.signals.map(x=>x.id).sort()).toEqual([...r.raw.sourceSignalIds].sort());
  expect(r.raw.body.split("\n\n")).toHaveLength(2);
  expect(r.raw.body).not.toMatch(/반드시|무조건|확실히|틀림없이|겠네요[.!?]|겠죠[.!?]|고요[.!?]/);
  expect(r.voice.filter(x=>x.code==="repeated_ending"||x.code==="formal_only_paragraph")).toEqual([]);
 }
 const composite=buildMonthlyCompositeSignals(buildMonthlyCompositeFacts(profile,2032)),monthly=buildMonthlyFortuneCopies(composite).map(copy=>({copy,signals:composite.months.find(m=>m.displayMonth===copy.displayMonth)!.signals.filter(s=>copy.sourceSignalIds.includes(s.id))}));
 const overall=[2027,2032].map(targetYear=>{
  const s=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot:buildYearlyCalculationSnapshot({profile,targetYear})})).overall;
  const copy=buildYearlyOverallCopy(s);
  return {targetYear,copy,voice:issues(copy.body)};
 });
 expect(overall[0].voice.filter(x=>["repeated_ending","formal_only_paragraph"].includes(x.code))).toEqual([]);
 const out=process.env.UNLOG_FINAL_REVIEW_DIR;
 if(out){mkdirSync(out,{recursive:true});writeFileSync(out+"/legacy-copy-review.json",JSON.stringify({actual,monthly,overall},null,2));}
});
