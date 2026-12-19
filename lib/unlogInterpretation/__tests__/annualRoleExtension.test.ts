import {describe,it,expect} from "vitest";
import {mkdirSync,writeFileSync} from "node:fs";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {buildAnnualRoleExtension,validateAnnualRoleExtension,type AnnualRoleOptions} from "../annualRoleExtension";
import {planNarrative} from "../narrativePlanner";
import {generateYearlyCopy} from "../copyGenerator";
import {validatePreviewScope} from "../previewScope";
import {validatePreviewClauses} from "../previewCopy";
import {validateInterpretation} from "../interpretationValidation";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import type {YearlyCalculationProfile} from "../../yearly/types";
const flags={p1s:true,p1f:true,p2:true},publication={annualRolePreview:true};
const actual=(id:string,year:number)=>buildEvidenceBundle(original(fixture.profiles.find(f=>f.id===id)!.profile as YearlyCalculationProfile,year));
const kinds=(b:ReturnType<typeof actual>)=>interpretEvidence(b,flags).annualRoleExtension!.decisions.map(d=>d.status);
const key=(x:{memberIds:string[]})=>x.memberIds.join(">");
describe("P1/P2 isolated structural semantics",()=>{
 it("checks exact actual core cases and secondary profile without forcing them",()=>{
  const a=interpretEvidence(actual("A",2027),flags),c=interpretEvidence(actual("C",2027),flags),e=interpretEvidence(actual("E",2027),flags);
  expect(a.annualRoleExtension!.decisions.map(x=>x.status)).toEqual(["not_applicable","applied","not_applicable"]);
  expect(c.annualRoleExtension!.decisions.map(x=>x.status)).toEqual(["applied","applied","not_applicable"]);
  expect(e.annualRoleExtension!.decisions.map(x=>x.status)).toEqual(["not_applicable","applied","applied"]);
  const s=c.annualRoleExtension!.surfaceObservations.find(o=>o.family==="officer")!;
  expect(s.familyBackground.status).toBe("hidden_known_to_annual_surface");expect(s.subtypeBackground.natalHiddenIds).toContain("natal.hour.hidden.middle:己");
  expect(s.annualMemberId).toBe("annual.branch");expect(s.subtype).toBe("정관");
  expect(a.annualRoleExtension!.surfaceObservations.find(o=>o.family==="officer")!.familyBackground.status).toBe("natal_surface_present");
  const p2=e.annualRoleExtension!.candidates.filter(x=>x.kind==="P2");
  expect(p2).toHaveLength(2);
  expect(p2.flatMap(x=>x.directPaths.map(key))).toEqual(expect.arrayContaining(["natal.month.stem>daeun.stem","natal.month.stem>natal.day.branch","natal.month.stem>annual.stem>daeun.stem","natal.month.stem>annual.stem>natal.day.branch"]));
  expect(p2.every(x=>x.counterPaths.some(p=>key(p)==="natal.month.branch>natal.month.stem")&&x.counterPaths.some(p=>p.memberIds.length===3&&p.annualAnchorIds.includes("annual.stem"))&&x.effect==="not_determined")).toBe(true);
  expect(kinds(actual("B",2027))).toEqual(["not_applicable","applied","not_applicable"]);
 });
 it("separates daeun-only, absent annual officer, direct but unanchored and limited cases",()=>{
  const f=interpretEvidence(actual("F01",2027),flags).annualRoleExtension!;
  expect(f.absence.find(x=>x.family==="officer")?.familyBackground.status).toBe("daeun_surface_only");expect(f.candidates).toEqual([]);
  // Build a genuine comparison population from the existing F01 evidence:
  // when the annual role participates, the background family remains daeun-only.
  const b=actual("F01",2027);
  expect(b.members.filter(m=>m.kind!=="hidden"&&m.scope==="natal"&&["정관","편관"].includes(m.tenGod??""))).toEqual([]);
  expect(b.members.some(m=>m.scope==="daeun"&&m.tenGod==="정관")).toBe(true);
  expect(kinds(actual("E",2028))[2]).toBe("not_applicable");
  expect(kinds(actual("F02",2027))[2]).toBe("not_applicable");
  for(const id of ["D","F03"])expect(kinds(actual(id,id==="D"?2027:2028))).toEqual(["held","held","held"]);
 });
 it("does not mistake subtype participation for a new family",()=>{
  const b=actual("F02",2027),e=interpretEvidence(b,flags).annualRoleExtension!;
  const o=e.surfaceObservations.find(x=>x.annualMemberId==="annual.stem")!;
  expect(o.subtypeBackground.status).toBe("hidden_known_to_annual_surface");
  expect(o.familyBackground.status).toBe("natal_surface_present");
 });
 it("rejects missing direct control, missing annual alternative, wrong member and duplicate identity",()=>{
  const b=actual("E",2027),r=interpretEvidence(b);
  const without=(from:string,targets:string[])=>({...b,elementEdges:b.elementEdges.filter(x=>!(x.from===from&&targets.includes(x.to)))});
  const ks=["daeun.stem","natal.day.branch"];
  for(const mutated of [without("natal.month.stem",ks),without("annual.stem",ks)]){
   expect(buildAnnualRoleExtension(mutated,r,flags)!.candidates.filter(x=>x.kind==="P2")).toEqual([]);
  }
  const other=structuredClone(r);
  for(const p of other.findings.find(f=>f.id==="R17")!.paths.filter(p=>p.memberIds.includes("natal.month.stem"))){
   p.edges[1].from="natal.year.stem"; // an extant same-element but distinct carrier
  }
  expect(buildAnnualRoleExtension(b,other,flags)!.candidates.filter(x=>x.kind==="P2")).toEqual([]);
  const polluted=structuredClone(b);polluted.members.push(polluted.members.find(x=>x.id==="natal.month.stem")!);
  expect(buildAnnualRoleExtension(polluted,r,flags)!.decisions.every(x=>x.status==="held")).toBe(true);
  const contaminated=structuredClone(b);contaminated.facts.find(x=>x.id==="natal.month.stem.tenGod")!.memberIds=["natal.year.stem"];
  expect(buildAnnualRoleExtension(contaminated,r,flags)!.candidates).toEqual([]);
 });
 it("never merges independently judged units or substitutes a group connection",()=>{
  const b=actual("C",2027),r=structuredClone(interpretEvidence(b));
  const g=r.semanticJudgment.coreJudgment.groups[0];
  r.semanticJudgment.coreJudgment.groups=g.unitIds.map((id,i)=>({...g,id:"isolated"+i,kind:"single",unitIds:[id],connectionIds:[]}));
  expect(buildAnnualRoleExtension(b,r,flags)!.candidates.filter(x=>x.kind==="P1-F")).toEqual([]);
  expect(validateInterpretation(b,r)).toContain("semantic_judgment_integrity");
  const e=actual("E",2025),q=structuredClone(interpretEvidence(e));
  const k=q.handoff.units.find(u=>u.id==="resource_relationships|natal.hour.stem|annual.stem")!;
  k.memberIds.push("daeun.stem");
  expect(buildAnnualRoleExtension(e,q,flags)!.candidates.filter(x=>x.kind==="P2"&&x.memberIds.includes("daeun.stem"))).toEqual([]);
 });
 it("independent switches, denied publication and extension integrity",()=>{
  const b=actual("E",2027),off=interpretEvidence(b);
  for(const opt of [{p1s:true},{p1f:true},{p2:true},flags] as AnnualRoleOptions[]){
   const on=interpretEvidence(b,opt),{annualRoleExtension,...old}=on;
   expect(old).toEqual(off);expect(validateAnnualRoleExtension(b,on)).toEqual([]);
   expect(planNarrative(on,b)).toEqual(planNarrative(off,b));
   expect(annualRoleExtension!.candidates.every(c=>c.kind==="P1-S"&&opt.p1s||c.kind==="P1-F"&&opt.p1f||c.kind==="P2"&&opt.p2)).toBe(true);
  }
  expect(interpretEvidence(b,{p1s:false,p1f:false,p2:false})).toEqual(off);
  const on=interpretEvidence(b,flags),p=planNarrative(on,b,{},publication),out=generateYearlyCopy(p);
  expect(out.status).toBe("generated");expect(out.previewScope.annualRoleExtension!.deliveries.every(d=>d.status==="delivered")).toBe(true);
  const forged=structuredClone(on);forged.annualRoleExtension!.candidates[0].memberIds.push("forged");
  expect(validateInterpretation(b,forged)).toContain("annual_role_extension_integrity");
  expect(()=>planNarrative(forged,b,{},publication)).toThrow();
  const removed=structuredClone(out.traces);
  for(const t of removed)t.annualRoleClauses=t.annualRoleClauses?.filter(c=>c.part!=="counter");
  expect(validatePreviewScope(p,removed,out.previewScope)).toContain("annual_extension_missing_mandatory_meaning");
 });
 it("captures actual canonical 34 and all 1470 context combinations, preserving legacy and separate meaning",()=>{
  const rows=[],examples=[],statuses:Record<string,number>={},checkedScopes=[];
  let checked=0;
  for(const f of fixture.profiles)for(const targetYear of f.id.startsWith("F")?[f.targetYear]:[2025,2026,2027,2028,2029,2030]){
   const b=actual(f.id,targetYear),off=interpretEvidence(b),on=interpretEvidence(b,flags);
   const {annualRoleExtension,...old}=on;expect(old).toEqual(off);expect(validateInterpretation(b,on)).toEqual([]);
   const before=planNarrative(off,b),p=planNarrative(on,b,{},publication),{annualRolePreview,...plain}=p;
   expect(plain).toEqual(before);expect(planNarrative(on,b)).toEqual(before);
   const legacy=generateYearlyCopy(before),copy=generateYearlyCopy(p);
   expect(generateYearlyCopy(structuredClone(p))).toEqual(copy);
   if(p.body){expect(validatePreviewScope(p,copy.traces,copy.previewScope)).toEqual([]);expect(validatePreviewClauses(p,copy.traces)).toEqual([]);expect(copy.previewScope.annualRoleExtension!.deliveries.every(d=>d.status==="delivered")).toBe(true);}
   else {expect(copy.status).toBe(legacy.status);expect(copy.title).toBeNull();expect(copy.body).toBeNull();}
   rows.push({id:f.id,targetYear,legacy,copy,extension:annualRoleExtension,plan:p});
   if(!f.id.startsWith("F"))for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
    const q=planNarrative(on,b,{love:love.key,career:career.key},publication),r=generateYearlyCopy(q);
    for(const k of ["source","state","meanings","groups","pathLedger","connections","originLedger","allowedClaimIds","prohibitedClaims","limitations","unresolved","annualRolePreview"] as const)expect(q[k]).toEqual(p[k]);
    if(q.body){expect(validatePreviewScope(q,r.traces,r.previewScope)).toEqual([]);expect(validatePreviewClauses(q,r.traces)).toEqual([]);}
    statuses[r.status]=(statuses[r.status]??0)+1;checked++;
    if(["A","C","E"].includes(f.id)&&targetYear===2027)examples.push({id:f.id,targetYear,love:love.key,career:career.key,status:r.status,title:r.title,body:r.body,scenes:r.appliedScenes,characters:r.characters,reasons:r.reasons,scope:r.previewScope.annualRoleExtension,trace:r.traces.flatMap(t=>t.annualRoleClauses??[])});
   }
   checkedScopes.push({id:f.id,targetYear,legacyStatus:legacy.status,newStatus:copy.status});
  }
  expect(rows).toHaveLength(34);expect(checked).toBe(1470);expect(examples).toHaveLength(147);
  expect(rows.filter(r=>r.copy.status==="limited")).toHaveLength(7);
  expect(rows.filter(r=>r.copy.status==="generated")).toHaveLength(27);
  const dir=process.env.UNLOG_P1P2_REPORT_DIR;
  if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/cases.json",JSON.stringify(rows));writeFileSync(dir+"/contexts.json",JSON.stringify({checked,statuses,examples}));writeFileSync(dir+"/summary.json",JSON.stringify({checked,checkedScopes,statuses}));}
 },120000);
});
