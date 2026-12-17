import {describe,it,expect} from "vitest";
import {mkdirSync,writeFileSync} from "node:fs";
import {fixture,original,canonicalSynthetic,syntheticInput} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {planNarrative} from "../narrativePlanner";
import type {NarrativePlan,NarrativeContext} from "../narrativePlanTypes";
import type {InterpretationResult,EvidencePath} from "../interpretationTypes";
import type {EvidenceBundle} from "../types";
import type {YearlyCalculationProfile} from "../../yearly/types";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
const sorted=(xs:readonly string[])=>[...xs].sort();
const unique=(xs:readonly string[])=>sorted([...new Set(xs)]);
const signature=(p:EvidencePath)=>JSON.stringify([[...p.memberIds].sort(),p.edges.map(e=>JSON.stringify([e.from,e.to,e.effect])).sort()]);
const byId=(id:string)=>fixture.profiles.find(r=>r.id===id)!;
function actual(id:string,year:number){
 const b=buildEvidenceBundle(original(byId(id).profile as YearlyCalculationProfile,year));
 return {bundle:b,result:interpretEvidence(b)};
}
function codes(p:NarrativePlan){return unique(p.meanings.map(m=>m.code));}
function noContext(p:NarrativePlan){return {...p,scenes:p.scenes.map(({context,...s})=>s)};}
function check(p:NarrativePlan,r:InterpretationResult,b:EvidenceBundle){
 const s=r.semanticJudgment;
 expect(p.source.status).toBe(s.coreJudgment.status);expect(p.source.ranking).toBe(s.ranking);
 expect(p.natalBackground).toEqual(s.natalInterpretation);
 expect(p.prohibitedClaims).toEqual(s.prohibitedClaims);
 expect(p.unresolved).toEqual(unique(r.unresolved));
 expect(p.policy).toMatchObject({readingVersion:"1.0.0",headlineCharacters:[25,40],bodyCharacters:[180,250],paragraphs:2,interpretationPercent:90,advicePercent:10,expressionOrderIsPriority:false});
 expect(p.allowedClaimIds).toEqual(sorted(s.allowedClaims));
 expect(p.limitations).toEqual(expect.arrayContaining([...s.limitations,...r.limitations]));
 expect(sorted(p.meanings.flatMap(m=>m.claimIds))).toEqual(sorted(s.allowedClaims));
 expect(sorted(p.excluded.map(e=>e.claimId))).toEqual(sorted(s.claims.filter(c=>!s.allowedClaims.includes(c.id)).map(c=>c.id)));
 if(!s.allowedClaims.length){
  expect(p.titleIntent).toBeNull();expect(p.body).toBeNull();expect(p.scenes).toEqual([]);expect(p.groups).toEqual([]);
  expect(p.meanings).toEqual([]);expect(p.expressions).toEqual([]);expect(p.originLedger).toEqual([]);return;
 }
 expect(p.state).toBe(s.coreJudgment.status);
 const paths=new Map(p.pathLedger.map(t=>[t.id,t]));
 expect(paths.size).toBe(p.pathLedger.length);
 const facts=new Map(b.facts.map(f=>[f.id,f]));
 const m=new Map(p.meanings.map(x=>[x.id,x]));
 const claimMap=new Map(s.claims.map(c=>[c.id,c]));
 for(const group of p.groups){
  const original=s.coreJudgment.groups.find(g=>g.id===group.groupId)!;
  expect(group.kind).toBe(original.kind);
  expect(sorted(group.units.map(u=>u.unitId))).toEqual(sorted(original.unitIds));
  expect(sorted(group.connectionIds)).toEqual(sorted(original.connectionIds));
  for(const u of group.units){
   const upstream=r.handoff.units.find(x=>x.id===u.unitId)!;
   expect(u.annualAnchorIds).toEqual(upstream.annualAnchorIds);
   expect(u.supportingClaimIds).toEqual(unique(s.supportingJudgments.filter(j=>j.unitId===u.unitId).flatMap(j=>j.claimIds).filter(id=>s.allowedClaims.includes(id))));
   expect(unique(u.flowSteps.flatMap(step=>step.meaningIds))).toEqual(unique([...u.subjectMeaningIds,...u.transitionMeaningIds]));
   for(const pair of u.perspectives.samePathPairs){
    const a=m.get(pair.opportunityMeaningId)!,c=m.get(pair.burdenMeaningId)!;
    expect(a.unitId).toBe(c.unitId);
    expect(pair.pathIds.every(id=>a.perspectives.some(v=>v.kind==="opportunity"&&v.pathIds.includes(id))&&c.perspectives.some(v=>v.kind==="burden"&&v.pathIds.includes(id)))).toBe(true);
   }
  }
 }
 expect(sorted(p.groups.map(g=>g.groupId))).toEqual(sorted(s.coreJudgment.groups.map(g=>g.id)));
 for(const meaning of p.meanings){
  expect(meaning.effect).toBe("not_determined");
  for(const trace of meaning.provenance){
   const c=claimMap.get(trace.claimId)!;
   expect(c.code).toBe(meaning.code);expect(c.unitId).toBe(meaning.unitId);expect(c.criterion).toBe(meaning.criterion);
   expect(trace.j01Evidence).toEqual(c.j01Evidence);
   expect(trace.originalClaimFactIds).toEqual(c.factIds);expect(trace.originalClaimOriginIds).toEqual(c.originIds);
   const expected=c.pathReferences.map(ref=>r.findings.find(f=>f.id===ref.findingId)!.paths.find(p=>p.memberIds.join(">")===ref.pathKey)!);
   expect(sorted(trace.directPathIds)).toEqual(unique(expected.map(signature)));
   expect(trace.directPathIds.every(id=>paths.get(id)?.path.annualAnchorIds.length)).toBe(true);
   expect(trace.annualInteractions).toHaveLength(s.annualInteraction.filter(t=>t.unitId===c.unitId&&c.pathReferences.some(ref=>ref.findingId===t.ruleId&&ref.pathKey===t.pathKey)).length);
   for(const a of trace.annualInteractions){
    const upstream=s.annualInteraction.find(t=>t.unitId===c.unitId&&t.ruleId===a.ruleId&&t.pathKey===a.pathKey)!;
    expect(a.tags).toEqual(upstream.tags);
    expect(a.backgroundPathIds).toEqual(unique(upstream.backgroundAnalogues.map(signature)));
    expect(a.backgroundPathIds.every(id=>paths.get(id)?.path.annualAnchorIds.length===0)).toBe(true);
    expect(a.counterPathIds).toEqual(unique(upstream.counterPaths.map(signature)));
   }
  }
  for(const q of meaning.qualifies){
   const a=m.get(q.meaningId)!;expect(a.unitId).toBe(meaning.unitId);expect(a.role).toBe("annual_subject");
   expect(q.sharedPathIds).toEqual(meaning.directPathIds.filter(id=>a.directPathIds.includes(id)));
  }
 }
 const connections=p.connections.flatMap(c=>c.bindings.map(b=>({edge:c.edge,...b})));
 expect(sorted(connections.map(c=>c.connectionId))).toEqual(sorted(s.judgmentConnections.map(c=>c.id)));
 for(const c of connections){
  const prev=s.judgmentConnections.find(x=>x.id===c.connectionId)!;
  expect(c.unitIds).toEqual(prev.unitIds);expect(c.edge).toEqual(prev.edge);expect(c.pathId).toBe(signature(prev.path));
 }
 expect(p.titleIntent?.groups.map(g=>g.groupId)).toEqual(p.groups.map(g=>g.groupId));
 expect(p.body?.paragraphs).toHaveLength(2);
 expect(unique(p.body!.paragraphs.flatMap(v=>v.expressionIds))).toEqual(sorted(p.expressions.map(e=>e.id)));
 expect(p.body!.paragraphs.flatMap(v=>v.expressionIds)).toHaveLength(p.expressions.length);
 expect(p.body!.paragraphs[1].closingMeaningIds.every(id=>m.get(id)?.role==="annual_subject")).toBe(true);
 expect(p.body!.paragraphs[1].closingGroupIds).toEqual(p.groups.map(g=>g.groupId));
 expect(p.body!.closingAddsNewMeaning).toBe(false);
 expect(unique(p.expressions.map(e=>e.code))).toHaveLength(p.expressions.length);
 expect(sorted(p.expressions.flatMap(e=>e.bindingIds))).toEqual(sorted(p.meanings.map(m=>m.id)));
 const mentionIds=p.expressions.flatMap(e=>[...e.evidenceMentionOriginIds,...e.contextMentionOriginIds]);
 expect(unique(mentionIds)).toHaveLength(mentionIds.length);
 expect(sorted(mentionIds)).toEqual(sorted(p.originLedger.map(o=>o.originId)));
 for(const e of p.expressions){
  const bs=e.bindingIds.map(id=>m.get(id)!);
  expect(bs.every(x=>x.code===e.code&&x.role===e.role)).toBe(true);
  expect(e.directFactIds).toEqual(unique(bs.flatMap(x=>x.directPathIds.flatMap(id=>paths.get(id)!.path.factIds)).filter(id=>facts.get(id)?.status==="known")));
  for(const id of [...e.backgroundFactIds,...e.relatedMatchFactIds,...e.counterFactIds])expect(facts.get(id)?.status).toBe("known");
 }
 expect(p.scenes.every(scene=>m.get(scene.meaningId)?.role==="annual_subject"&&scene.mode==="illustrative_only_not_event")).toBe(true);
}
describe("Phase 1C actual semantic to narrative contracts",()=>{
 it("captures and independently checks all 34 actual cases, no new claim, no input mutation",()=>{
  const rows=[];
  for(const row of fixture.profiles)for(const year of row.id.startsWith("F")?[row.targetYear]:[2025,2026,2027,2028,2029,2030]){
   const {bundle,result}=actual(row.id,year);
   const before=JSON.stringify({bundle,result});
   const plan=planNarrative(result,bundle);
   check(plan,result,bundle);
   expect(planNarrative(structuredClone(result),structuredClone(bundle))).toEqual(plan);
   const contextual=planNarrative(result,bundle,{career:"employed",love:"married"});
   expect(noContext(contextual)).toEqual(plan);
   expect(JSON.stringify({bundle,result})).toBe(before);
   rows.push({id:row.id,targetYear:year,plan,exampleContextScenes:contextual.scenes});
  }
  expect(rows).toHaveLength(34);
  expect(rows.filter(r=>r.plan.state==="composite")).toHaveLength(8);
  expect(rows.filter(r=>r.plan.state==="parallel")).toHaveLength(19);
  expect(rows.filter(r=>r.plan.state==="limited")).toHaveLength(7);
  const dir=process.env.UNLOG_NARRATIVE_REPORT_DIR;
  if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/narrative-plans.json",JSON.stringify(rows,null,2));}
 },120000);
 it("A C E preserve materially different qualified themes and actual annual structure, not labels or scores",()=>{
  const a=actual("A",2027),c=actual("C",2027),e=actual("E",2027);
  expect(a.result.temporal.annual?.ganzhi).toBe(c.result.temporal.annual?.ganzhi);expect(c.result.temporal.annual?.ganzhi).toBe(e.result.temporal.annual?.ganzhi);
  const ap=planNarrative(a.result,a.bundle),cp=planNarrative(c.result,c.bundle),ep=planNarrative(e.result,e.bundle);
  expect(codes(ap)).toEqual(expect.arrayContaining(["support_under_control_or_drain_context","selective_knowledge_support","existing_structure_reconnected"]));
  expect(codes(ap)).not.toContain("annual_connection_added");
  expect(codes(cp)).toEqual(expect.arrayContaining(["rooted_support_with_activity_resource_path","established_knowledge_support","annual_connection_added","similar_role_independent_share"]));
  expect(codes(ep)).toEqual(expect.arrayContaining(["support_and_drain_control_context","creation_completion_activity","shared_resource_allocation_perspective"]));
  expect(codes(ep)).not.toContain("rooted_support_with_activity_resource_path");
  expect(ap.scenes.some(s=>s.axis==="shared_allocation")).toBe(false);
  expect(cp.scenes.some(s=>s.axis==="shared_allocation")).toBe(true);
  expect(ep.scenes.some(s=>s.axis==="shared_allocation")).toBe(true);
  expect(ap.titleIntent?.mode).toBe("summarize_connected");
  expect(cp.body?.paragraphs[0].expressionIds).toContain("annual_connection_added");
  expect(ep.body?.paragraphs[1].expressionIds).toContain("support_and_drain_control_context");
 });
 it("A 2028 reconnect and C 2027 genuine new requirement path remain distinct",()=>{
  const a=actual("A",2028),c=actual("C",2027);
  const ap=planNarrative(a.result,a.bundle),cp=planNarrative(c.result,c.bundle);
  expect(ap.meanings.find(m=>m.code==="existing_structure_reconnected"&&m.provenance.some(p=>p.annualInteractions.some(t=>t.pathKey==="annual.stem>daeun.stem>natal.day.stem"&&t.backgroundPathIds.length)))).toBeDefined();
  expect(cp.meanings.find(m=>m.code==="annual_connection_added"&&m.provenance.some(p=>p.annualInteractions.some(t=>t.pathKey==="annual.branch>natal.month.branch>natal.day.stem"&&!t.backgroundPathIds.length)))).toBeDefined();
 });
 it("E direct-versus-context scope remains exact",()=>{
  const {bundle,result}=actual("E",2027),p=planNarrative(result,bundle);
  const m=p.meanings.find(m=>m.code==="support_and_drain_control_context"&&m.unitId.startsWith("requirements_and_support"))!;
  const trace=m.provenance[0],paths=p.pathLedger.filter(t=>trace.directPathIds.includes(t.id));
  expect(unique(paths.flatMap(t=>t.path.memberIds))).toEqual(["annual.branch","natal.day.stem","natal.month.branch"]);
  expect(trace.j01Evidence?.conditionMemberIds.length).toBeGreaterThan(3);
  expect(trace.j01Evidence?.backgroundRef).toBe("natalInterpretation");
  expect(p.expressions.find(e=>e.code===m.code)?.backgroundFactIds).toContain("natal.strength");
 });
 it("F01 exactly preserves six units and source bridge pairs, never a transitive pair",()=>{
  const {bundle,result}=actual("F01",2027),p=planNarrative(result,bundle);
  expect(p.groups[0].units).toHaveLength(6);
  expect(p.connections.flatMap(t=>t.bindings)).toHaveLength(10);
  expect(p.connections).toHaveLength(3);
  check(p,result,bundle);
 });
 it("F04 retains three independent groups even when identical wording is reused",()=>{
  const {bundle,result}=actual("F04",2030),p=planNarrative(result,bundle);
  expect(p.groups).toHaveLength(3);expect(p.connections).toEqual([]);
  const expr=p.expressions.find(e=>e.code==="activity_to_resource_path")!;
  expect(expr.bindingIds).toHaveLength(3);expect(expr.mode).toBe("shared_wording_separate_scopes");
  expect(p.titleIntent?.groups).toHaveLength(3);expect(p.body?.arrangement).toBe("parallel_threads_no_priority");
  expect(p.groups.every(g=>g.connectionIds.length===0)).toBe(true);
 });
 it("ignores legacy primary and ranking for narrative selection",()=>{
  const {bundle,result}=actual("A",2027),original=planNarrative(result,bundle);
  const mutated=structuredClone(result);mutated.primary={status:"no_supported_finding",findingIds:[],secondaryFindingIds:[],reason:"legacy only"};
  mutated.handoff.ranking="none";mutated.handoff.eligibleUnitIds=[];
  expect(planNarrative(mutated,bundle)).toEqual(original);
 });
 it("blocked actual missing annual creates no fallback, and time-unknown stays restricted",()=>{
  const i=original(byId("A").profile as YearlyCalculationProfile,2027);i.normalized.seyun=[];
  const b=buildEvidenceBundle(i),r=interpretEvidence(b),p=planNarrative(r,b,{career:"job_seeking",love:"new_connection"});
  expect(p.state).toBe("blocked");check(p,r,b);
  for(const id of ["D","F03"]){
   const q=actual(id,id==="D"?2027:2028);const plan=planNarrative(q.result,q.bundle,{career:"career_transition",love:"engaged"});
   expect(plan.state).toBe("limited");expect(plan.titleIntent).toBeNull();expect(plan.body).toBeNull();expect(plan.scenes).toEqual([]);
  }
 });
 it("no allowlisted claims never yields a copyable plan even if legacy has findings",()=>{
  const {bundle,result}=actual("A",2027);result.semanticJudgment.allowedClaims=[];
  const p=planNarrative(result,bundle);expect(p.state).toBe("blocked");expect(p.source.status).toBe("composite");expect(p.body).toBeNull();expect(p.meanings).toEqual([]);
 });
 it("rejects fabricated allowed claim or path even if legacy metadata exists",()=>{
  const {bundle,result}=actual("A",2027);
  const fake=structuredClone(result);fake.semanticJudgment.allowedClaims.push("not-real");
  expect(()=>planNarrative(fake,bundle)).toThrow("unresolved allowed claim");
  const wrong=structuredClone(result);
  // Replace the selected claim reference, not the shared object also owned by
  // its handoff unit. This is a claim-only corruption counterexample.
  const wrongClaim=wrong.semanticJudgment.claims.find(c=>wrong.semanticJudgment.allowedClaims.includes(c.id))!;
  wrongClaim.pathReferences[0]={...wrongClaim.pathReferences[0],pathKey:"fake"};
  expect(()=>planNarrative(wrong,bundle)).toThrow("claim path outside unit");
  // Separately corrupt the matching reference in both authorities: the
  // actual annual finding path still must exist, not just agree by alias.
  const aliased=structuredClone(result);
  const ac=aliased.semanticJudgment.claims.find(c=>aliased.semanticJudgment.allowedClaims.includes(c.id))!;
  const old={...ac.pathReferences[0]};
  const au=aliased.handoff.units.find(u=>u.id===ac.unitId)!;
  const ar=au.pathReferences.find(r=>r.findingId===old.findingId&&r.pathKey===old.pathKey)!;
  ac.pathReferences[0].pathKey="fake";ar.pathKey="fake";
  expect(()=>planNarrative(aliased,bundle)).toThrow("missing actual annual finding path");
  const other=structuredClone(bundle);other.targetYear++;
  expect(()=>planNarrative(result,other)).toThrow("evidence bundle identity");
 });
 it("rejects inconsistent restricted allowlist, fabricated connection, or missing factual edge",()=>{
  const {bundle,result}=actual("F01",2027);
  const limited=structuredClone(result);limited.semanticJudgment.coreJudgment.status="limited";
  expect(()=>planNarrative(limited,bundle)).toThrow("restricted source authorized claims");
  const fake=structuredClone(result);
  // Replace the edge object itself to falsify only the asserted bridge.
  const bridge=fake.semanticJudgment.judgmentConnections[0];
  bridge.edge={...bridge.edge,from:"fake"};
  expect(()=>planNarrative(fake,bundle)).toThrow("missing actual connection edge");
  // If both the bridge and path are corrupted to agree, raw signed direction
  // evidence is still required. Exercise this independently rather than
  // weakening the preceding assertion.
  const both=structuredClone(result);const bc=both.semanticJudgment.judgmentConnections[0];
  const oldEdge={...bc.edge};const pathEdge=bc.path.edges.find(e=>e.from===oldEdge.from&&e.to===oldEdge.to&&e.effect===oldEdge.effect)!;
  bc.edge.from="fake";pathEdge.from="fake";
  expect(()=>planNarrative(both,bundle)).toThrow("path not supported by evidence bundle");
  const missing=structuredClone(bundle);missing.elementEdges=[];
  expect(()=>planNarrative(result,missing)).toThrow("path not supported by evidence bundle");
 });
 it("controlled canonical and original malformed cases retain upstream limits",()=>{
  for(const row of fixture.synthetic){
   const b=buildEvidenceBundle(canonicalSynthetic(row)),r=interpretEvidence(b),p=planNarrative(r,b);
   check(p,r,b);
  }
  const row=fixture.synthetic.find(r=>r.id==="S03")!;
  const b=buildEvidenceBundle(syntheticInput(row)),r=interpretEvidence(b);
  expect(planNarrative(r,b).body).toBeNull();
 });
 it("all 1470 context combinations preserve the complete plan outside scene permissions",()=>{
  let checked=0,contextsWithScene=0;
  const matrix=[];
  for(const row of fixture.profiles.slice(0,5))for(const year of [2025,2026,2027,2028,2029,2030]){
   const {bundle,result}=actual(row.id,year),base=planNarrative(result,bundle),canonical=JSON.stringify(base);
   let count=0,sceneVariants=0;
   for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
    const ctx:NarrativeContext={love:love.key,career:career.key};
    const p=planNarrative(result,bundle,ctx);
    expect(JSON.stringify(noContext(p))).toBe(canonical);
    if(p.scenes.some(s=>s.context)){contextsWithScene++;sceneVariants++;}
    expect(p.scenes.filter(s=>s.context?.dimension==="love").every(s=>s.axis==="shared_allocation")).toBe(true);
    checked++;count++;
   }
   matrix.push({id:row.id,targetYear:year,count,sceneVariants,status:base.state});
  }
  expect(checked).toBe(1470);expect(contextsWithScene).toBeGreaterThan(0);
  const dir=process.env.UNLOG_NARRATIVE_REPORT_DIR;
  if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/context-matrix.json",JSON.stringify({checked,contextsWithScene,matrix},null,2));}
 },120000);
 it("year-to-year presentation differs where actual semantic meaning differs; no forced variation",()=>{
  const rows=[2025,2026,2027,2028,2029,2030].map(year=>{const {bundle,result}=actual("A",year);return planNarrative(result,bundle);});
  expect(codes(rows[0])).not.toEqual(codes(rows[2]));
  expect(rows[2].body?.arrangement).not.toBe(rows[3].body?.arrangement);
  const c=[2028,2029,2030].map(year=>{const {bundle,result}=actual("C",year);return planNarrative(result,bundle);});
  // Equal broad semantic code set is permitted, and not fabricated into distinct outcomes.
  expect(codes(c[0])).toEqual(codes(c[2]));expect(codes(c[0])).not.toEqual(codes(c[1]));
 });
});
