import {describe,it,expect} from "vitest";
import {fixture,original,canonicalSynthetic,syntheticInput} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {validateInterpretation} from "../interpretationValidation";
import {buildSemanticJudgment} from "../judgmentCriteria";
import {EvidenceIndex} from "../interpretationEvidence";
import type {YearlyCalculationProfile} from "../../yearly/types";
const b=(i=0,year=2027)=>buildEvidenceBundle(original(fixture.profiles[i].profile as YearlyCalculationProfile,year));
const r=(i=0,year=2027)=>interpretEvidence(b(i,year));
const codes=(i:number)=>r(i).semanticJudgment.claims.map(c=>c.code);
describe("J01-J04 pre-implementation acceptance contract",()=>{
 it("J01 distinguishes actual support conditions A C E, not a score-only rank",()=>{
  expect(codes(0)).toContain("support_under_control_or_drain_context");
  expect(codes(2)).toContain("rooted_support_with_activity_resource_path");
  expect(codes(4)).toContain("support_and_drain_control_context");
  for(const i of [0,2,4]){const s=r(i).semanticJudgment;expect(s.ranking).toBe("not_established");expect(s.claims.every(c=>c.effect==="not_determined")).toBe(true);}
 });
 it("J01 requires an actual month edge and root, not just D category",()=>{
  const x=b(2);x.elementEdges=x.elementEdges.filter(e=>!(e.from==="natal.day.stem"&&e.to==="natal.month.branch"));
  expect(interpretEvidence(x).semanticJudgment.claims.some(c=>c.code==="rooted_support_with_activity_resource_path")).toBe(false);
  const y=b(2);y.rootMatches=y.rootMatches.filter(m=>!m.memberIds.includes("natal.day.stem"));
  expect(interpretEvidence(y).semanticJudgment.claims.some(c=>c.code==="rooted_support_with_activity_resource_path")).toBe(false);
 });
 it("J01 positional controls retain distinct month evidence",()=>{
  const a=interpretEvidence(buildEvidenceBundle(canonicalSynthetic(fixture.synthetic[0]))).semanticJudgment.natalInterpretation;
  const c=interpretEvidence(buildEvidenceBundle(canonicalSynthetic(fixture.synthetic[1]))).semanticJudgment.natalInterpretation;
  expect(a.monthDirection).not.toBe(c.monthDirection);
 });
 it("J02 qualifies only actual path members with subtype and scope",()=>{
  const a=r(0).semanticJudgment,c=r(2).semanticJudgment,e=r(4).semanticJudgment;
  expect(a.claims.some(q=>q.code==="selective_knowledge_support"&&q.memberIds.includes("daeun.stem"))).toBe(true);
  expect(c.claims.some(q=>q.code==="established_knowledge_support"&&q.memberIds.includes("natal.month.branch"))).toBe(true);
  expect(c.claims.some(q=>q.code==="similar_role_independent_share"&&q.memberIds.includes("daeun.stem"))).toBe(true);
  expect(e.claims.some(q=>q.code==="shared_resource_allocation_perspective"&&q.memberIds.includes("daeun.branch"))).toBe(true);
  expect(e.claims.some(q=>q.code==="creation_completion_activity"&&q.memberIds.includes("natal.month.stem"))).toBe(true);
  expect(c.claims.some(q=>q.code==="expression_improvement_activity")).toBe(true);
  for(const i of [0,2,4])for(const q of r(i).semanticJudgment.claims.filter(q=>q.criterion==="J02"))expect(q.pathReferences.length).toBeGreaterThan(0);
 });
 it("J02 no hidden-only or absent path activation, no new rule IDs",()=>{
  const x=b(0);x.elementEdges=x.elementEdges.filter(e=>e.to!=="annual.stem");
  const z=interpretEvidence(x);
  expect(z.semanticJudgment.claims.some(c=>c.code==="expression_improvement_activity"&&c.memberIds.includes("annual.stem"))).toBe(false);
  expect(z.appliedRuleIds).not.toContain("R26");expect(z.appliedRuleIds).not.toContain("R27");
 });
 it("J03 actual daeun mediator vs natal support source",()=>{
  expect(r(0).semanticJudgment.annualInteraction.some(t=>t.tags.includes("daeun_mediated")&&t.memberIds.includes("daeun.stem")&&t.ruleId==="R16")).toBe(true);
  expect(r(4).semanticJudgment.annualInteraction.some(t=>t.tags.includes("daeun_mediated")&&t.ruleId==="R16")).toBe(false);
  for(const i of [0,2,4])for(const t of r(i).semanticJudgment.annualInteraction){
   expect(t.annualAnchorIds.length).toBeGreaterThan(0);
   for(const p of t.backgroundAnalogues)expect(p.annualAnchorIds).toEqual([]);
   if(t.tags.includes("annual_connection_added"))expect(t.backgroundAnalogues).toEqual([]);
  }
 });
 it("J03 directly relevant month relation is preserved without resolving effect",()=>{
  const z=r(0),s=z.semanticJudgment;
  expect(s.claims.some(c=>c.relationGroupIds.some(id=>z.temporal.relationGroups.some(g=>g.id===id&&g.candidateMemberIds.includes("natal.month.branch")&&g.candidateMemberIds.includes("annual.branch"))))).toBe(true);
  expect(s.claims.every(c=>c.effect==="not_determined")).toBe(true);
 });
 it("J04 explicit annual bridge joins A's two families without ranking either",()=>{
  const s=r(0).semanticJudgment;
  expect(s.coreJudgment.status).toBe("composite");
  expect(s.judgmentConnections.some(c=>c.kind==="annual_control_tension"&&c.edge?.from==="annual.stem"&&c.edge.to==="daeun.stem")).toBe(true);
  expect(s.ranking).toBe("not_established");
  expect(s.coreJudgment.groups.flatMap(g=>g.unitIds).sort()).toEqual(r(0).handoff.eligibleUnitIds.slice().sort());
 });
 it("J04 day master and same year alone cannot merge independent units",()=>{
  const z=r(0),x=new EvidenceIndex(b(0)),h=structuredClone(z.handoff);
  for(const u of h.units){u.annualCounterPaths=[];u.backgroundCounterPaths=[];}
  h.structuralTensions=[];
  const s=buildSemanticJudgment(x,z.natal,z.temporal,z.findings,h);
  expect(s.coreJudgment.status).toBe("parallel");
  expect(s.judgmentConnections).toEqual([]);
 });
 it("J04 distinct wealth units are not merged merely because family matches",()=>{
  const z=r(0,2025);expect(z.handoff.units.length).toBeGreaterThan(1);
  for(const c of z.semanticJudgment.judgmentConnections)expect(c.unitIds.map(id=>z.handoff.units.find(u=>u.id===id)!.family)[0]).not.toBe(c.unitIds.map(id=>z.handoff.units.find(u=>u.id===id)!.family)[1]);
 });
 it("J04 blocked semantic conflict remains blocked",()=>{
  const z=r(),h=structuredClone(z.handoff);h.readiness="blocked";h.ranking="none";
  const s=buildSemanticJudgment(new EvidenceIndex(b()),z.natal,z.temporal,z.findings,h);
  expect(s.coreJudgment.status).toBe("blocked");expect(s.allowedClaims).toEqual([]);
 });
 it("J01-J04 preserve unknown hour, extreme strength, malformed hidden roles",()=>{
  expect(r(3).semanticJudgment.coreJudgment.status).toBe("limited");
  expect(r(3).semanticJudgment.allowedClaims).toEqual([]);
  for(const row of fixture.synthetic.filter(z=>["S03","S07"].includes(z.id))){
   const z=interpretEvidence(buildEvidenceBundle(canonicalSynthetic(row)));
   expect(z.semanticJudgment.coreJudgment.status).toBe("limited");expect(z.semanticJudgment.allowedClaims).toEqual([]);
  }
  for(const row of fixture.synthetic.filter(z=>["S03","S04","S09","S10","S11","S12"].includes(z.id))){
   const z=interpretEvidence(buildEvidenceBundle(syntheticInput(row)));
   expect(z.semanticJudgment.coreJudgment.status).toBe("blocked");expect(z.semanticJudgment.allowedClaims).toEqual([]);
  }
 });
 it("missing annual blocks all annual claims",()=>{
  const i=original(fixture.profiles[0].profile as YearlyCalculationProfile,2027);i.normalized.seyun=[];
  const s=interpretEvidence(buildEvidenceBundle(i)).semanticJudgment;
  expect(s.coreJudgment.status).toBe("blocked");expect(s.claims).toEqual([]);
 });
 it("all claims and bridges reference actual known facts and source origins, and validation rejects tampering",()=>{
  for(const i of [0,1,2,3,4,5,6,7,8]){
   const x=b(i),z=interpretEvidence(x),s=z.semanticJudgment;
   expect(validateInterpretation(x,z)).toEqual([]);
   expect(interpretEvidence(structuredClone(x))).toEqual(z);
   for(const c of s.claims){expect(c.factIds.length).toBeGreaterThan(0);expect(c.factIds.every(id=>x.facts.some(f=>f.id===id&&f.status==="known"))).toBe(true);expect(new Set(c.originIds).size).toBe(c.originIds.length);}
   const bad=structuredClone(z);bad.semanticJudgment.allowedClaims.push("fake");
   expect(validateInterpretation(x,bad)).toContain("semantic_judgment_integrity");
  }
 });
});
