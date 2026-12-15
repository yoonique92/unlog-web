import {it,expect} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {calculateSajuWithBoundaryPolicies} from "../../saju/policyAdapter";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "../../yearly/buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "../../yearly/buildYearlyInterpretationSignals";
import {buildYearlyOverallCopy} from "../../yearly/buildYearlyOverallCopy";
import {buildYearlyResultReviewFree,buildYearlyResultReviewPaid} from "../../yearly/buildYearlyResultReview";
import {analyzeStrength} from "../../myeongri/strength";
import {analyzeWithFrozenCandidateDAnalysis} from "../../myeongri/strengthCandidateD";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import {buildEvidenceBundle} from "../evidenceAdapter";
import type {YearlyCalculationProfile} from "../../yearly/types";
import fixture from "./golden-structural-fixture.json";
it("capture complete original and candidate comparison records",()=>{
 const rows=[],calculations=[];
 for(const row of fixture.profiles)for(const targetYear of (row.id.startsWith("F")?[row.targetYear]:[2025,2026,2027,2028,2029,2030])){
  const profile=row.profile as YearlyCalculationProfile;
  const normalized=calculateSajuWithBoundaryPolicies({birthDate:profile.birthDate,birthHour:profile.birthHour,birthMinute:profile.birthMinute,birthTimeUnknown:profile.birthTimeUnknown,calendar:profile.calendarType,gender:profile.gender,targetYear}).normalized;
  const snapshot=buildYearlyCalculationSnapshot({profile,targetYear}),facts=buildYearlyInterpretationFacts({snapshot}),s=buildYearlyInterpretationSignals(facts);
  const b=buildEvidenceBundle({normalized,snapshot,facts,signals:[...s.overall,...s.career,...s.money,...s.love,...s.condition]});
  calculations.push({id:row.id,targetYear,snapshot,facts,signals:s,formulaA:analyzeStrength(normalized),candidateD:analyzeWithFrozenCandidateDAnalysis(normalized),bundle:b,overall:buildYearlyOverallCopy(s.overall)});
  if(row.id.startsWith("F"))continue;
  for(let i=0;i<7;i++){
   const input={profile,targetYear,love:LOVE_SITUATIONS[i].key,career:CAREER_SITUATIONS[i].key};
   const free=buildYearlyResultReviewFree(input),paid=buildYearlyResultReviewPaid(input);
   const copies=[free,...paid.sections.map(s=>s.copy!),...paid.monthly];
   expect(copies).toHaveLength(19);rows.push({id:row.id,targetYear,input,copies});
  }
 }
 expect(rows).toHaveLength(210);expect(calculations).toHaveLength(34);
 const path=process.env.UNLOG_STABILIZATION_SNAPSHOT;
 if(path){mkdirSync(path.substring(0,path.lastIndexOf("/")),{recursive:true});writeFileSync(path,JSON.stringify({rows,calculations}));}
},120000);
