import {it,expect} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {validateInterpretation} from "../interpretationValidation";
import type {YearlyCalculationProfile} from "../../yearly/types";
it("capture all thirty actual profile-year judgments, and four additional profiles",()=>{
 const rows=[];
 for(const row of fixture.profiles)for(const targetYear of row.id.startsWith("F")?[row.targetYear]:[2025,2026,2027,2028,2029,2030]){
  const b=buildEvidenceBundle(original(row.profile as YearlyCalculationProfile,targetYear));
  const result=interpretEvidence(b);
  expect(validateInterpretation(b,result)).toEqual([]);
  expect(interpretEvidence(structuredClone(b))).toEqual(result);
  rows.push({id:row.id,targetYear,bundle:b,result});
 }
 expect(rows.length).toBe(34);
 const path=process.env.UNLOG_QUALITY_CAPTURE;
 if(path){mkdirSync(path.slice(0,path.lastIndexOf("/")),{recursive:true});writeFileSync(path,JSON.stringify(rows));}
},120000);
