import { describe, expect, it } from "vitest";
import { buildYearlyResultReviewFree, type YearlyResultReviewInput } from "./buildYearlyResultReview";
import { buildYearlyCalculationSnapshot } from "./buildYearlyCalculationSnapshot";
import { buildYearlyInterpretationFacts } from "./buildYearlyInterpretationFacts";
import { buildYearlyInterpretationSignals } from "./buildYearlyInterpretationSignals";
import { buildYearlyPreviewEvidence } from "./buildYearlyPreviewEvidence";
import { choosePreviewStory } from "./yearlyPreviewNarratives";
import { LOVE_SITUATIONS, CAREER_SITUATIONS } from "../yearlyReadingContext";
const input:YearlyResultReviewInput={profile:{birthDate:"2000-01-15",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"},targetYear:2027,love:"married",career:"career_transition"};
const profiles=[input.profile,{...input.profile,birthDate:"1991-06-22"},{...input.profile,birthDate:"1995-09-18",gender:"male" as const},{...input.profile,birthDate:"2001-01-15",birthTimeUnknown:true,birthHour:12},{...input.profile,birthDate:"1985-07-06",calendarType:"lunar" as const}];
function evidence(i:YearlyResultReviewInput){const snapshot=buildYearlyCalculationSnapshot({profile:i.profile,targetYear:i.targetYear});const signals=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot}));return buildYearlyPreviewEvidence(i.profile,snapshot,signals.overall);}
function validate(v:{headline:string;body:string}){
 expect(v.headline.length,v.headline).toBeGreaterThanOrEqual(25);
 expect(v.headline.length,v.headline).toBeLessThanOrEqual(40);
 expect(v.body.length,v.body).toBeGreaterThanOrEqual(180);
 expect(v.body.length,v.body).toBeLessThanOrEqual(250);
 expect(v.body.split("\n\n")).toHaveLength(2);
 expect(v.body).not.toMatch(/십성|대운|세운|용신|결제|운석|평소 성향에서도|다음 일을 살피|선택의 현실성|일상의 균형을 눈여겨/);
}
describe("free narrative evidence",()=>{
 it("public adapter returns only free fields and uses actual annual evidence",()=>{
  const actual=buildYearlyResultReviewFree(input),e=evidence(input),copy=choosePreviewStory(e,input.love,input.career);
  expect(Object.keys(actual).sort()).toEqual(["body","headline","sourceSignalIds","year"]);
  expect(actual.headline).toBe(copy.headline);expect(actual.body).toBe(copy.body);expect(actual.sourceSignalIds).toEqual(e.sourceSignalIds);validate(actual);
 });
 it("covers every context pair without forcing irrelevant context or changing evidence",()=>{
  const headlines=new Set<string>(),bodies=new Set<string>(),stories=new Set<string>(),contexts=new Set<string>();let count=0,min=Infinity,max=0,titleMin=Infinity,titleMax=0;
  for(const profile of profiles)for(const targetYear of [2025,2026,2027,2028,2029,2030]){
   const e=evidence({...input,profile,targetYear});const saved=JSON.stringify(e);
   if(profile.birthTimeUnknown){expect(e.pillars.length).toBe(3);expect(Object.values(e.visibleElements).reduce((a,b)=>a+b,0)).toBe(6);expect(e.hidden.every(h=>h.pillar!=="hour")).toBe(true);expect(e.transits.every(t=>!t.memberKeys.includes("natal.hour"))).toBe(true);}
   for(const {key:love} of LOVE_SITUATIONS)for(const {key:career} of CAREER_SITUATIONS){
    const v=choosePreviewStory(e,love,career);validate(v);
    headlines.add(v.headline);bodies.add(v.body);stories.add(v.decision.story);contexts.add(v.decision.context);count++;min=Math.min(min,v.body.length);max=Math.max(max,v.body.length);titleMin=Math.min(titleMin,v.headline.length);titleMax=Math.max(titleMax,v.headline.length);
   }
   expect(JSON.stringify(e)).toBe(saved);
  }
  expect(headlines.size).toBeGreaterThan(5);expect(bodies.size).toBeGreaterThan(20);expect(contexts.has("none")).toBe(true);expect(contexts.has("career")).toBe(true);
  console.log("NARRATIVE MATRIX PASS",JSON.stringify({count,profiles:profiles.length,years:6,headlines:headlines.size,bodies:bodies.size,stories:[...stories],contexts:[...contexts],min,max,titleMin,titleMax}));
 });
 it("compares five synthetic cases and the same situation across charts and years",()=>{
  const cases=[input,{...input,profile:profiles[1]},{...input,targetYear:2028},{...input,profile:profiles[2],career:"freelance_self_employed" as const,love:"new_connection" as const},{...input,profile:profiles[3],career:"student" as const,love:"prefer_single" as const}];
  const results=cases.map((i,n)=>{const e=evidence(i),v=choosePreviewStory(e,i.love,i.career);validate(v);console.log("NARRATIVE EXAMPLE",JSON.stringify({case:n+1,profile:i.profile,year:i.targetYear,love:i.love,career:i.career,headline:v.headline,body:v.body,length:v.body.length,decision:v.decision,evidence:{pillars:e.pillars,dayMaster:e.dayMaster,season:e.season,visibleElements:e.visibleElements,counts:e.counts,monthFamily:e.monthFamily,hidden:e.activeHidden.map(h=>({pillar:h.pillar,stem:h.stem,role:h.role,family:h.family})),strength:e.strength,annual:e.annual,daeun:e.daeun,transits:e.transits,signals:e.sourceSignalIds}}));return v;});
  expect(results[0].body).not.toBe(results[1].body);expect(results[0].body).not.toBe(results[2].body);
  const e=evidence(input),alt=choosePreviewStory(e,input.love,"student");
  expect(alt.body).not.toBe(results[0].body);expect(alt.decision.story).toBe(results[0].decision.story);
  console.log("CONTEXT ONLY COMPARISON",JSON.stringify({before:results[0].body,after:alt.body,story:alt.decision.story}));
 });
});
