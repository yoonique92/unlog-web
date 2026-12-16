import {it,expect} from "vitest";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import type {YearlyCalculationProfile} from "../../yearly/types";
it("J03 reconnects an existing natal-only R09 output-to-wealth path without activating it as annual",()=>{
 const row=fixture.profiles[0];
 const b=buildEvidenceBundle(original(row.profile as YearlyCalculationProfile,2027));
 const r=interpretEvidence(b);
 const a=r.semanticJudgment.annualInteraction.find(t=>t.ruleId==="R17"&&t.pathKey==="natal.day.stem>natal.year.branch>annual.stem");
 expect(a).toBeDefined();
 expect(a?.tags).toContain("existing_structure_reconnected");
 expect(a?.backgroundAnalogues.some(p=>p.memberIds.join(">")==="natal.day.stem>natal.year.branch>natal.month.stem")).toBe(true);
 expect(a?.backgroundAnalogues.every(p=>p.annualAnchorIds.length===0)).toBe(true);
 expect(r.findings.every(f=>f.paths.every(p=>p.annualAnchorIds.length>0))).toBe(true);
});
