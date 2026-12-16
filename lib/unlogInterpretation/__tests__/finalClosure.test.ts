import {describe,it,expect} from "vitest";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {validateInterpretation} from "../interpretationValidation";
import {buildSemanticJudgment} from "../judgmentCriteria";
import {EvidenceIndex,carrier,unique} from "../interpretationEvidence";
import type {YearlyCalculationProfile} from "../../yearly/types";
import type {InterpretationResult,CompositeRuleId} from "../interpretationTypes";
import type {QualifiedClaim} from "../judgmentCriteriaTypes";
const bundle=(id:string,year:number)=>buildEvidenceBundle(original(fixture.profiles.find(p=>p.id===id)!.profile as YearlyCalculationProfile,year));
const results=(id:string,year:number)=>interpretEvidence(bundle(id,year));
const pkey=(ids:string[])=>ids.join(">");
function pathMembers(r:InterpretationResult,c:QualifiedClaim){
 return unique(c.pathReferences.flatMap(ref=>r.findings.filter(f=>f.id===ref.findingId).flatMap(f=>f.paths.filter(p=>pkey(p.memberIds)===ref.pathKey).flatMap(p=>p.memberIds))));
}
const fixedJ03:[string,number,CompositeRuleId,string,string][]=[
 ["A",2028,"R16","annual.stem>daeun.stem>natal.day.stem","daeun.branch>daeun.stem>natal.day.stem"],
 ["A",2030,"R16","annual.branch>daeun.stem>natal.day.stem","daeun.branch>daeun.stem>natal.day.stem"],
 ["B",2026,"R18","natal.day.stem>natal.day.branch>annual.branch","natal.day.stem>natal.day.branch>natal.hour.branch"],
 ["B",2027,"R18","natal.day.stem>natal.day.branch>annual.stem","natal.day.stem>natal.day.branch>natal.hour.branch"],
 ["C",2025,"R18","natal.day.stem>natal.day.branch>annual.branch","natal.day.stem>natal.day.branch>natal.hour.stem"],
 ["C",2025,"R18","natal.day.stem>natal.year.branch>annual.branch","natal.day.stem>natal.year.branch>natal.hour.stem"],
 ["C",2026,"R18","natal.day.stem>natal.day.branch>annual.stem","natal.day.stem>natal.day.branch>natal.hour.stem"],
 ["C",2026,"R18","natal.day.stem>natal.year.branch>annual.stem","natal.day.stem>natal.year.branch>natal.hour.stem"]
];
describe("Final closure: fixed pre-implementation audit cases",()=>{
 it("all seven E background-only drain contexts retain the natal evidence without pretending it participates",()=>{
  let checks=0;
  for(const year of [2027,2028,2029,2030]){
   const r=results("E",year),s=r.semanticJudgment;
   expect(s.natalInterpretation.drainControlMemberIds.length).toBe(12);
   for(const c of s.claims.filter(c=>c.code==="support_and_drain_control_context")){
    const actual=pathMembers(r,c);
    if(actual.some(id=>s.natalInterpretation.drainControlMemberIds.includes(id)))continue;
    checks++;
    expect(c.memberIds).toEqual(actual);
    expect(c.memberIds.some(id=>s.natalInterpretation.drainControlMemberIds.includes(id))).toBe(false);
    expect(c.j01Evidence?.backgroundRef).toBe("natalInterpretation");
    expect(c.j01Evidence?.conditionMemberIds).toEqual(expect.arrayContaining(s.natalInterpretation.drainControlMemberIds));
    expect(c.j01Evidence?.conditionFactIds).toEqual(expect.arrayContaining(["natal.strength","natal.month.season"]));
   }
  }
  expect(checks).toBe(7);
 });
 it("retains direct drain members when they actually participate in the resource path",()=>{
  const s=results("E",2027).semanticJudgment;
  const c=s.claims.find(c=>c.code==="support_and_drain_control_context"&&c.unitId.startsWith("resource_relationships"))!;
  expect(c.memberIds).toContain("natal.month.stem");
  expect(c.memberIds).toContain("natal.year.stem");
  expect(c.memberIds).not.toContain("natal.hour.stem");
 });
 it("keeps actual annual and background opposing paths separate from the positive path and excludes unrelated controls",()=>{
  const a=results("A",2027).semanticJudgment.claims.find(c=>c.code==="support_with_control_direction"&&c.unitId.startsWith("requirements_and_support"))!;
  const paths=a.j01Evidence!.counterPaths;
  expect(paths.some(p=>p.annualAnchorIds.length&&p.edges.some(e=>e.from==="annual.stem"&&e.to==="daeun.stem"))).toBe(true);
  expect(paths.some(p=>!p.annualAnchorIds.length&&p.edges.some(e=>e.from==="natal.hour.stem"&&e.to==="daeun.stem"))).toBe(true);
  expect(a.memberIds).not.toContain("annual.stem");
  expect(a.memberIds).not.toContain("natal.hour.stem");
  const e=results("E",2027).semanticJudgment.claims.find(c=>c.code==="support_and_drain_control_context"&&c.unitId.startsWith("requirements_and_support"))!;
  expect(e.j01Evidence!.counterPaths.some(p=>p.edges.some(x=>x.from==="daeun.stem"&&x.to==="daeun.branch"))).toBe(false);
  const r=results("A",2027);
  const contextual=r.semanticJudgment.claims.filter(c=>c.criterion==="J01");
  const rel=r.temporal.relationGroups.find(g=>g.candidateMemberIds.includes("natal.month.branch")&&g.candidateMemberIds.includes("annual.branch"))!;
  expect(contextual.some(c=>c.relationGroupIds.includes(rel.id)||c.j01Evidence!.backgroundRelationGroupIds.includes(rel.id))).toBe(true);
  expect(rel.effect).toBe("not_determined");
 });
 it("keeps exact day-root conditions without promoting unrelated root/exposure endpoints to path members",()=>{
  const b=bundle("C",2027),r=interpretEvidence(b),s=r.semanticJudgment;
  const c=s.claims.find(c=>c.code==="rooted_support_with_activity_resource_path")!;
  expect(c.j01Evidence!.conditionMatchIds).toEqual(s.natalInterpretation.exactDayRootIds);
  expect(c.memberIds).not.toContain("natal.year.hidden.main:壬");
  expect(c.j01Evidence!.conditionMemberIds).toContain("natal.year.hidden.main:壬");
  expect(c.matchIds).not.toEqual(expect.arrayContaining(s.natalInterpretation.exactDayRootIds));
  const index=new EvidenceIndex(b);
  for(const q of s.claims.filter(c=>c.criterion==="J01")){
   const cs=q.memberIds.filter(id=>id!=="natal.day.stem").map(id=>carrier(index.members.get(id)!));
   for(const id of q.matchIds){
    const m=[...b.rootMatches,...b.exposureMatches].find(m=>m.id===id)!;
    expect(m.memberIds.some(mid=>mid!=="natal.day.stem"&&cs.includes(carrier(index.members.get(mid)!)))).toBe(true);
   }
  }
  const bad=structuredClone(r);
  bad.semanticJudgment.claims.find(c=>c.code==="rooted_support_with_activity_resource_path")!.memberIds.push("natal.year.hidden.main:壬");
  expect(validateInterpretation(b,bad)).toContain("j01_direct_path_scope");
 });
 it.each(fixedJ03)("%s %i %s %s reconnects an existing nonannual structure", (id,year,ruleId,pathKey,backgroundKey)=>{
  const r=results(id,year);
  const t=r.semanticJudgment.annualInteraction.find(t=>t.ruleId===ruleId&&t.pathKey===pathKey)!;
  expect(t.tags).toContain("existing_structure_reconnected");
  expect(t.tags).not.toContain("annual_connection_added");
  expect(t.backgroundAnalogues.some(p=>pkey(p.memberIds)===backgroundKey)).toBe(true);
  expect(t.backgroundAnalogues.every(p=>!p.annualAnchorIds.length)).toBe(true);
  expect(r.findings.every(f=>f.paths.every(p=>p.annualAnchorIds.length))).toBe(true);
 });
 it("genuinely new annual R16 in C 2027 stays new; removing the A background edge also restores the new tag",()=>{
  const c=results("C",2027).semanticJudgment.annualInteraction.find(t=>t.ruleId==="R16"&&t.pathKey==="annual.branch>natal.month.branch>natal.day.stem")!;
  expect(c.tags).toContain("annual_connection_added");expect(c.backgroundAnalogues).toEqual([]);
  const b=bundle("A",2028),r=interpretEvidence(b);
  const t=r.semanticJudgment.annualInteraction.find(t=>t.ruleId==="R16"&&t.pathKey==="annual.stem>daeun.stem>natal.day.stem")!;
  expect(t.backgroundAnalogues.length).toBe(1);
  b.elementEdges=b.elementEdges.filter(e=>!(e.from==="daeun.branch"&&e.to==="daeun.stem"));
  const after=buildSemanticJudgment(new EvidenceIndex(b),r.natal,r.temporal,r.findings,r.handoff).annualInteraction.find(q=>q.unitId===t.unitId&&q.ruleId===t.ruleId&&q.pathKey===t.pathKey)!;
  expect(after.tags).toContain("annual_connection_added");expect(after.backgroundAnalogues).toEqual([]);
  expect(after.tags).toContain("daeun_mediated");
 });
 it("all 34 actual rows: every J01 direct member/fact comes from referenced paths and every related match/counter has a non-day link",()=>{
  let count=0,claims=0;
  for(const row of fixture.profiles)for(const year of row.id.startsWith("F")?[row.targetYear]:[2025,2026,2027,2028,2029,2030]){
   const b=bundle(row.id,year),r=interpretEvidence(b),idx=new EvidenceIndex(b);
   count++;expect(validateInterpretation(b,r)).toEqual([]);
   for(const c of r.semanticJudgment.claims.filter(c=>c.criterion==="J01")){
    claims++;const ids=pathMembers(r,c);
    expect(c.memberIds).toEqual(ids);
    expect(c.factIds).toEqual(unique(ids.flatMap(id=>idx.factIds(idx.members.get(id)!))));
    expect(c.j01Evidence?.backgroundRef).toBe("natalInterpretation");
    expect(c.j01Evidence!.counterPaths.every(p=>p.memberIds.some(id=>id!=="natal.day.stem"&&ids.includes(id)))).toBe(true);
   }
  }
  expect(count).toBe(34);expect(claims).toBeGreaterThan(0);
 },120000);
});
