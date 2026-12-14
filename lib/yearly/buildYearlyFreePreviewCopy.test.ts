import { describe, expect, it } from "vitest";
import { buildYearlyResultReviewFree, type YearlyResultReviewInput } from "./buildYearlyResultReview";
import { buildYearlyCalculationSnapshot } from "./buildYearlyCalculationSnapshot";
import { buildYearlyInterpretationFacts } from "./buildYearlyInterpretationFacts";
import { buildYearlyInterpretationSignals } from "./buildYearlyInterpretationSignals";
import { buildYearlyOverallCopy } from "./buildYearlyOverallCopy";
import { LOVE_SITUATIONS, CAREER_SITUATIONS } from "../yearlyReadingContext";
const input: YearlyResultReviewInput = { profile: { birthDate: "2000-01-15", birthHour: 13, birthMinute: 0, birthTimeUnknown: false, calendarType: "solar", gender: "female" }, targetYear: 2027, love: "married", career: "career_transition" };
describe("free-only preview summary",()=>{
 it("uses existing evidence and returns only the free fields",()=>{
  const snapshot=buildYearlyCalculationSnapshot({profile:input.profile,targetYear:input.targetYear});
  const signals=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot}));
  const before=buildYearlyOverallCopy(signals.overall),after=buildYearlyResultReviewFree(input);
  expect(Object.keys(after).sort()).toEqual(["body","headline","sourceSignalIds","year"]);
  expect(after.sourceSignalIds.every(id=>signals.overall.some(s=>s.id===id))).toBe(true);
  expect(after.sourceSignalIds.length).toBeGreaterThan(0);
  expect(after.body.length).toBeGreaterThanOrEqual(180);
  expect(after.body.length).toBeLessThanOrEqual(250);
  console.log("FREE COPY COMPARISON",JSON.stringify({before:{headline:before.headline,body:before.body,length:before.body.length},after:{...after,length:after.body.length}}));
 });
 it("varies across profiles, years and all choices; stays within the requested copy range",()=>{
  const profiles=[input.profile,{...input.profile,birthDate:"1991-06-22"},{...input.profile,birthDate:"1995-09-18",gender:"male" as const},{...input.profile,birthDate:"2001-01-15",birthTimeUnknown:true,birthHour:12},{...input.profile,birthDate:"1985-07-06",calendarType:"lunar" as const}];
  const headlines=new Set<string>(),bodies=new Set<string>();let count=0,min=Infinity,max=0,titleMin=Infinity,titleMax=0;
  for(const profile of profiles)for(const targetYear of [2025,2026,2027,2028,2029,2030]){
    for(let i=0;i<7;i++){
      const value=buildYearlyResultReviewFree({profile,targetYear,love:LOVE_SITUATIONS[i].key,career:CAREER_SITUATIONS[i].key});
      expect(value.body.split("\n\n")).toHaveLength(2);
      expect(value.body.length,JSON.stringify({profile,targetYear,i,value})).toBeGreaterThanOrEqual(180);
      expect(value.body.length,JSON.stringify({profile,targetYear,i,value})).toBeLessThanOrEqual(250);
      expect(value.headline.length,value.headline).toBeGreaterThanOrEqual(25);
      expect(value.headline.length,value.headline).toBeLessThanOrEqual(40);
      expect(value.body).not.toMatch(/십성|대운|세운|용신|결제|운석/);
      headlines.add(value.headline);bodies.add(value.body);count++;min=Math.min(min,value.body.length);max=Math.max(max,value.body.length);titleMin=Math.min(titleMin,value.headline.length);titleMax=Math.max(titleMax,value.headline.length);
    }
  }
  expect(headlines.size).toBeGreaterThan(5);expect(bodies.size).toBeGreaterThan(30);
  const loves=LOVE_SITUATIONS.map(({key})=>buildYearlyResultReviewFree({...input,love:key}).body);
  const careers=CAREER_SITUATIONS.map(({key})=>buildYearlyResultReviewFree({...input,career:key}).body);
  expect(new Set(loves).size).toBe(7);expect(new Set(careers).size).toBe(7);
  console.log("FREE PERSONALIZATION PASS",JSON.stringify({count,profiles:profiles.length,years:6,headlineVariants:headlines.size,bodyVariants:bodies.size,min,max,titleMin,titleMax,loveVariants:7,careerVariants:7}));
 });
});
