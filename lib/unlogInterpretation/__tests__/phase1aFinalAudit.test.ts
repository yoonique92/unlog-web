import {it,expect} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {calculateSajuWithBoundaryPolicies} from "../../saju/policyAdapter";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "../../yearly/buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "../../yearly/buildYearlyInterpretationSignals";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {analyzeWithFrozenCandidateDAnalysis} from "../../myeongri/strengthCandidateD";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import {buildYearlyOverallCopy} from "../../yearly/buildYearlyOverallCopy";
import {buildYearlyCareerCopy} from "../../yearly/buildYearlyCareerCopy";
import {buildYearlyMoneyCopy} from "../../yearly/buildYearlyMoneyCopy";
import {buildYearlyLoveCopy} from "../../yearly/buildYearlyLoveCopy";
import {buildYearlyConditionCopy} from "../../yearly/buildYearlyConditionCopy";
import {buildYearlyResultReviewFree,buildYearlyResultReviewPaid} from "../../yearly/buildYearlyResultReview";
import {validateFortuneVoice} from "../../fortuneCopy/voiceValidation";
import type {YearlyCalculationProfile} from "../../yearly/types";
import fixture from "./golden-structural-fixture.json";
const dir="audit-results"; mkdirSync(dir,{recursive:true});
it("audit all 1470 context combinations at unchanged Phase 1A",()=>{
 const rows=[];let total=0;
 for(const row of fixture.profiles.slice(0,5))for(const targetYear of [2025,2026,2027,2028,2029,2030]){
  const profile=row.profile as YearlyCalculationProfile;
  const normalized=calculateSajuWithBoundaryPolicies({birthDate:profile.birthDate,birthHour:profile.birthHour,birthMinute:profile.birthMinute,birthTimeUnknown:profile.birthTimeUnknown,calendar:profile.calendarType,gender:profile.gender,targetYear}).normalized;
  const snapshot=buildYearlyCalculationSnapshot({profile,targetYear});
  const facts=buildYearlyInterpretationFacts({snapshot});
  const s=buildYearlyInterpretationSignals(facts);
  const input={normalized,snapshot,facts,signals:[...s.overall,...s.career,...s.money,...s.love,...s.condition]};
  const b=buildEvidenceBundle(input);
  expect(b.strength).toEqual(analyzeWithFrozenCandidateDAnalysis(normalized));
  expect(b.temporal.annual).toEqual(snapshot.timing.annual);
  expect(b.temporal.targetDaeun).toEqual(snapshot.timing.targetDaeun);
  expect(b.invalidEvidence).toEqual([]); expect(b.missingEvidence).toEqual([]);
  expect(b.activeSemanticRuleIds).toEqual([]);
  if(profile.birthTimeUnknown){expect(b.members.some(m=>m.position==="hour")).toBe(false);expect(Object.values(b.natal.visibleElements).reduce((a,c)=>a+c,0)).toBe(6);}
  const ids=new Set(b.members.map(m=>m.id));
  expect(ids.size).toBe(b.members.length);
  for(const f of b.facts)for(const id of f.memberIds)expect(ids.has(id)).toBe(true);
  for(const e of b.elementEdges){expect(ids.has(e.from)&&ids.has(e.to)).toBe(true);}
  for(const r of b.relations){for(const id of r.candidateMemberIds)expect(ids.has(id)).toBe(true);if(r.status==="ambiguous_membership")expect(r.confirmedMemberIds).toEqual([]);}
  for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
   const withContext={...input,love:love.key,career:career.key};
   expect(buildEvidenceBundle(withContext)).toEqual(b);total++;
  }
  rows.push({id:row.id,targetYear,contexts:49,score:b.strength?.score,level:b.strength?.level,members:b.members.length,facts:b.facts.length,relations:b.relations.length,ambiguous:b.ambiguousEvidence});
 }
 expect(total).toBe(1470);writeFileSync(dir+"/matrix.json",JSON.stringify({total,rows},null,2));console.log("AUDIT_MATRIX "+JSON.stringify({total,rows}));
},120000);
it("collect diagnostics for existing quality assertions without changing them",()=>{
 const profile:YearlyCalculationProfile={birthDate:"1992-01-14",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"};
 const result=[2027,2032].map(targetYear=>{
  const snapshot=buildYearlyCalculationSnapshot({profile,targetYear}),facts=buildYearlyInterpretationFacts({snapshot}),s=buildYearlyInterpretationSignals(facts);
  const copies=[buildYearlyOverallCopy(s.overall),buildYearlyCareerCopy({signals:s.career,career:"employed"}),buildYearlyMoneyCopy(s.money),buildYearlyLoveCopy({signals:s.love,love:"married"}),buildYearlyConditionCopy(s.condition)];
  return {targetYear,copies:copies.map(c=>({...c,sentences:c.body.split(/(?<=[.!?])\s+/).filter(Boolean).length,paragraphs:c.body.split("\n\n").length,chars:c.body.length,headlineChars:c.headline.length,voice:validateFortuneVoice(c.body,{contentKind:"yearly_section",checkParagraphTone:true,checkAbstractLanguage:true})}))};
 });
 const titles=[];for(const birthTimeUnknown of [false,true])for(const targetYear of [2026,2027,2028,2032]){
  const input={profile:{...fixture.profiles[0].profile,birthTimeUnknown} as YearlyCalculationProfile,targetYear,love:"dating" as const,career:"employed" as const};
  const free=buildYearlyResultReviewFree(input),paid=buildYearlyResultReviewPaid(input);
  titles.push({birthTimeUnknown,targetYear,titles:[free.headline,...paid.sections.flatMap(s=>s.copy?[s.copy.headline]:[]),...paid.monthly.map(m=>m.headline)],sections:paid.sections.map(s=>({key:s.key,available:!!s.copy}))});
 }
 writeFileSync(dir+"/quality.json",JSON.stringify({result,titles},null,2));
 console.log("AUDIT_QUALITY "+JSON.stringify({result,titles}));
 expect(result).toHaveLength(2);
});
