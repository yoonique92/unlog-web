import {describe,it,expect} from "vitest";
import {buildYearlyCalculationSnapshot} from "./buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "./buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "./buildYearlyInterpretationSignals";
import {buildMonthlyCompositeFacts} from "./buildMonthlyCompositeFacts";
import {buildMonthlyCompositeSignals} from "./buildMonthlyCompositeSignals";
import {buildMonthlyFortuneCopies} from "./buildMonthlyFortuneCopy";
import {buildYearlySocialStudyCopies} from "./buildYearlySocialStudyCopies";
import {renderSocialStudy} from "./yearlySocialStudyNarratives";
import {buildYearlyResultReviewPaid,buildYearlyResultReviewFree,type YearlyResultReviewInput} from "./buildYearlyResultReview";
import {CAREER_SITUATIONS} from "../yearlyReadingContext";
const base:YearlyResultReviewInput={profile:{birthDate:"2000-01-15",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"},targetYear:2027,love:"married",career:"career_transition"};
const profiles=[base.profile,{...base.profile,birthDate:"1991-06-22"},{...base.profile,birthDate:"1995-09-18",gender:"male" as const},{...base.profile,birthDate:"2001-01-15",birthTimeUnknown:true,birthHour:12},{...base.profile,birthDate:"1985-07-06",calendarType:"lunar" as const}];
function calculate(i:YearlyResultReviewInput){const snapshot=buildYearlyCalculationSnapshot({profile:i.profile,targetYear:i.targetYear});const annualSignals=buildYearlyInterpretationSignals(buildYearlyInterpretationFacts({snapshot})).overall;const monthlyFacts=buildMonthlyCompositeFacts(i.profile,i.targetYear),monthlySignals=buildMonthlyCompositeSignals(monthlyFacts);const result=buildYearlySocialStudyCopies({...i,snapshot,annualSignals,monthlyFacts,monthlySignals});return {result,monthlyFacts,monthlySignals,annualSignals};}
describe("independent paid social and study readings",()=>{
 it("validates 210 chart/year/career cases, including real month evidence and unknown time",()=>{
 const bodies=[new Set<string>(),new Set<string>()],headlines=[new Set<string>(),new Set<string>()],modes=[new Set<string>(),new Set<string>()];let count=0,min=Infinity,max=0,windows=0;
 for(const profile of profiles)for(const targetYear of [2025,2026,2027,2028,2029,2030]){
 const {result,monthlyFacts,monthlySignals,annualSignals}=calculate({...base,profile,targetYear});const e=result.evidence;const saved=JSON.stringify(e);
 if(profile.birthTimeUnknown){expect(e.pillars).toHaveLength(3);expect(e.hidden.every(x=>x.pillar!=="hour")).toBe(true);expect(e.transits.every(x=>!x.memberKeys.includes("natal.hour"))).toBe(true);expect(e.noblePositions).not.toContain("hour");}
 const validIds=new Set([...annualSignals.map(s=>s.id),...monthlySignals.months.flatMap(m=>m.signals.map(s=>s.id))]);
 for(const w of [e.socialWindow,e.studyWindow])if(w){const f=monthlyFacts.find(m=>m.calendar.displayMonth===w.month)!;expect(f.calendar.seasonalYear).toBe(targetYear);expect(w.period).toEqual(f.monthly.period);expect(w.relations.length).toBeGreaterThan(0);expect(w.sourceSignalIds.every(id=>validIds.has(id))).toBe(true);windows++;}
 const contextBodies=[new Set<string>(),new Set<string>()];
 for(const {key:career} of CAREER_SITUATIONS){const rendered=renderSocialStudy(e,career);
 for(const [j,copy] of [rendered.social,rendered.study].entries()){expect(copy.headline.length,copy.headline).toBeGreaterThanOrEqual(20);expect(copy.headline.length,copy.headline).toBeLessThanOrEqual(30);expect(copy.body.length,copy.body).toBeGreaterThanOrEqual(500);expect(copy.body.length,copy.body).toBeLessThanOrEqual(800);expect(copy.body.split("\n\n")).toHaveLength(4);expect(copy.body).not.toMatch(/십성|용신|격국|신강|신약|일간|세운|대운|반드시 합격/);expect(copy.sourceSignalIds.length).toBeGreaterThan(0);expect(copy.sourceSignalIds.every(id=>validIds.has(id))).toBe(true);const w=j===0?e.socialWindow:e.studyWindow;if(w)expect(copy.body).toContain(w.month+"월 절기 이후");else expect(copy.body).not.toMatch(/\d+월/);bodies[j].add(copy.body);headlines[j].add(copy.headline);contextBodies[j].add(copy.body);min=Math.min(min,copy.body.length);max=Math.max(max,copy.body.length);}
 count++;
 }
 expect(contextBodies.every(x=>x.size===7)).toBe(true);expect(JSON.stringify(e)).toBe(saved);modes[0].add(e.social);modes[1].add(e.study);
 }
 expect(headlines.every(x=>x.size>=3)).toBe(true);
 console.log("SOCIAL STUDY MATRIX PASS",JSON.stringify({count,profiles:5,years:6,careerContexts:7,bodies:bodies.map(x=>x.size),headlines:headlines.map(x=>x.size),modes:modes.map(x=>[...x]),min,max,verifiedMonthWindows:windows}));
 });
 it("logs full five synthetic profiles and preserves existing content, context invariants and month copies",()=>{
 const cases=[base,{...base,profile:profiles[1]},{...base,profile:profiles[2],career:"freelance_self_employed" as const},{...base,profile:profiles[3],career:"student" as const},{...base,profile:profiles[4],career:"homemaker" as const}];
 const results=cases.map((i,n)=>{const {result,monthlySignals}=calculate(i),paid=buildYearlyResultReviewPaid(i);expect(paid.sections[4].copy).toEqual(result.social);expect(paid.sections[5].copy).toEqual(result.study);expect(paid.monthly).toEqual(buildMonthlyFortuneCopies(monthlySignals));expect(paid.sections[0].copy.body).not.toBe(result.social.body);expect(paid.sections[2].copy.body).not.toBe(result.study.body);
 expect(result.social.body).not.toMatch(/배우자|연애|데이트|결혼/);
 const free=buildYearlyResultReviewFree(i);expect(free).not.toHaveProperty("sections");
 console.log("SOCIAL STUDY EXAMPLE",JSON.stringify({case:n+1,profile:i.profile,year:i.targetYear,career:i.career,social:result.social,study:result.study,evidence:result.evidence}));return result;});
 expect(results[0].social.body).not.toBe(results[1].social.body);expect(results[0].study.body).not.toBe(results[1].study.body);
 const years=[2025,2026,2027,2028,2029,2030].map(targetYear=>calculate({...base,targetYear}).result);
 expect(new Set(years.map(r=>r.social.body)).size).toBeGreaterThan(1);expect(new Set(years.map(r=>r.study.body)).size).toBeGreaterThan(1);
 const different=renderSocialStudy(results[0].evidence,"student");expect(different.social.body).not.toBe(results[0].social.body);expect(different.study.body).not.toBe(results[0].study.body);expect(different.social.headline).toBe(results[0].social.headline);
 const otherLove=buildYearlyResultReviewPaid({...base,love:"new_connection"});expect(otherLove.sections.slice(4)).toEqual(buildYearlyResultReviewPaid(base).sections.slice(4));
 console.log("SOCIAL STUDY YEAR COMPARISON",JSON.stringify(years.map((r,i)=>({year:2025+i,social:r.social.headline,study:r.study.headline,socialMonth:r.evidence.socialWindow?.month,studyMonth:r.evidence.studyWindow?.month}))));
 });
});
