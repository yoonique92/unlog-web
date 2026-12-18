import {describe,it,expect} from "vitest";
import {mkdirSync,writeFileSync} from "node:fs";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {planNarrative} from "../narrativePlanner";
import {generateYearlyCopy} from "../copyGenerator";
import {makePreviewScope,mayDefer,validatePreviewScope} from "../previewScope";
import {validatePreviewClauses} from "../previewCopy";
import type {NarrativePlan,NarrativeContext} from "../narrativePlanTypes";
import type {PreviewCopyResult} from "../copyResultTypes";
import type {YearlyCalculationProfile} from "../../yearly/types";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";

const byId=(id:string)=>fixture.profiles.find(r=>r.id===id)!;
function actual(id:string,year:number){
  const bundle=buildEvidenceBundle(original(byId(id).profile as YearlyCalculationProfile,year));
  return {bundle,result:interpretEvidence(bundle)};
}
function plan(id:string,year:number,context:NarrativeContext={}){
  const {bundle,result}=actual(id,year);return planNarrative(result,bundle,context);
}
const sort=(a:string[])=>[...a].sort();
const unique=(a:string[])=>sort([...new Set(a)]);
function verify(p:NarrativePlan,r:PreviewCopyResult){
  expect(r.source.ranking).toEqual(p.source.ranking);
  expect(r.allowedClaimIds).toEqual(p.allowedClaimIds);
  expect(r.prohibitedClaims).toEqual(p.prohibitedClaims);
  expect(r.limitations).toEqual(p.limitations);
  expect(r.unresolved).toEqual(p.unresolved);
  expect(r.omissions).toEqual(p.omissions);
  expect(r.excluded).toEqual(p.excluded);
  expect(r.previewScope.groups).toEqual(p.groups);
  expect(r.previewScope.connections).toEqual(p.connections);
  expect(r.previewScope.originLedger).toEqual(p.originLedger);
  expect(r.previewScope.limitations).toEqual(p.limitations);
  expect(r.previewScope.ranking).toBe(p.source.ranking);
  expect(validatePreviewScope(p,r.traces,r.previewScope)).toEqual([]);
  expect(validatePreviewClauses(p,r.traces)).toEqual([]);
  if(!p.body){
    expect(r.status).toEqual(p.state);expect(r.title).toBeNull();expect(r.body).toBeNull();expect(r.traces).toEqual([]);return;
  }
  expect(r.body).toBe(r.paragraphs.join("\n\n"));
  expect(r.paragraphs).toHaveLength(2);
  expect(r.characters.title).toBe(Array.from(r.title!).length);
  expect(r.characters.body).toBe(Array.from(r.body!).length);
  expect(r.unexpressedMeaningIds).toEqual([]);
  expect(Object.values(r.previewScope.preserved).every(Boolean)).toBe(true);
  const delivered=r.traces.flatMap(t=>t.deliveryMeaningIds??[]);
  const deferred=r.previewScope.deliveries.filter(d=>d.disposition==="deferred");
  expect(sort([...delivered,...deferred.map(d=>d.meaningId)])).toEqual(sort(p.meanings.map(m=>m.id)));
  for(const d of deferred){
    const m=p.meanings.find(m=>m.id===d.meaningId)!;
    expect(m.code).toBe("daeun_mediated");expect(mayDefer(m,p)).toBe(true);
    expect(d.deferredSource).toEqual(m);expect(d.sentenceIndices).toEqual([]);
  }
  for(const t of r.traces){
    expect(t.paragraph===0?r.title:r.paragraphs[t.paragraph-1]).toContain(t.text);
    expect(t.scenes.every(s=>p.scenes.some(x=>JSON.stringify(s)===JSON.stringify(x)))).toBe(true);
    expect(t.directConnectionIds.every(id=>p.connections.some(c=>c.bindings.some(b=>b.connectionId===id&&b.unitIds.every(u=>t.unitIds.includes(u)))))).toBe(true);
  }
  expect(unique([...delivered,...deferred.map(d=>d.meaningId)].flatMap(id=>p.meanings.find(m=>m.id===id)!.claimIds))).toEqual(sort(p.allowedClaimIds));
  expect(sort([...r.appliedScenes.map(s=>s.meaningId),...r.omittedScenes.map(s=>s.scene.meaningId)])).toEqual(sort(p.scenes.map(s=>s.meaningId)));
  expect(r.appliedScenes.filter(s=>s.context?.dimension==="love").every(s=>s.axis==="shared_allocation")).toBe(true);
  if(r.status==="generated"){
    expect(r.validation.errors).toEqual([]);expect(r.validation.voiceIssues).toEqual([]);
    expect(r.characters.title).toBeGreaterThanOrEqual(25);expect(r.characters.title).toBeLessThanOrEqual(40);
    expect(r.characters.body).toBeGreaterThanOrEqual(180);expect(r.characters.body).toBeLessThanOrEqual(250);
  }else{expect(r.status).toBe("needs_review");expect(r.reasons.length).toBeGreaterThan(0);expect(r.body!.length).toBeGreaterThan(0);}
  expect(r.validation.qualitativeReview).toBe("required_not_certified");
}
function invariant(r:PreviewCopyResult){
  return {source:r.source,allowedClaimIds:r.allowedClaimIds,prohibitedClaims:r.prohibitedClaims,limitations:r.limitations,unresolved:r.unresolved,
    groups:r.previewScope.groups,connections:r.previewScope.connections,origins:r.previewScope.originLedger,
    deliveries:r.previewScope.deliveries.map(({sentenceIndices,...d})=>d),preserved:r.previewScope.preserved};
}
describe("Phase 1D B preview publication contract",()=>{
  it("executes all 34 actual profiles, keeps source exact, captures complete outputs",()=>{
    const rows=[];
    for(const f of fixture.profiles)for(const year of f.id.startsWith("F")?[f.targetYear]:[2025,2026,2027,2028,2029,2030]){
      const {bundle,result}=actual(f.id,year),p=planNarrative(result,bundle),snapshot=JSON.stringify(p),copy=generateYearlyCopy(p);
      verify(p,copy);expect(JSON.stringify(p)).toBe(snapshot);expect(generateYearlyCopy(structuredClone(p))).toEqual(copy);
      const ctx=planNarrative(result,bundle,{career:"employed",love:"married"}),contextual=generateYearlyCopy(ctx);
      verify(ctx,contextual);expect(invariant(contextual)).toEqual(invariant(copy));
      rows.push({id:f.id,targetYear:year,copy,contextual});
    }
    expect(rows).toHaveLength(34);
    expect(rows.filter(r=>r.copy.source.state==="composite")).toHaveLength(8);
    expect(rows.filter(r=>r.copy.source.state==="parallel")).toHaveLength(19);
    expect(rows.filter(r=>r.copy.status==="limited")).toHaveLength(7);
    expect(rows.filter(r=>r.copy.status==="generated")).toHaveLength(27);
    const dir=process.env.UNLOG_COPY_REPORT_DIR;if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/copy-results.json",JSON.stringify(rows,null,2));}
  },120000);
  it("preserves A/C/E personalized material distinctions with no event claim",()=>{
    const a=generateYearlyCopy(plan("A",2027)),c=generateYearlyCopy(plan("C",2027)),e=generateYearlyCopy(plan("E",2027));
    expect(a.body).toMatch(/부담이나 제약/);expect(a.body).toContain("골라");expect(a.body).not.toContain("나누고");
    expect(c.body).toContain("익힌 지식");expect(c.body).toContain("기반");expect(c.body).toContain("각자의 몫");expect(c.body).toContain("새롭게");expect(c.body).toContain("다시");
    expect(e.body).toMatch(/도움을 받는 면과 일을 감당/);expect(e.body).toMatch(/만들어 완성/);expect(e.body).toContain("나누고");
    expect(new Set([a.title,c.title,e.title]).size).toBe(3);
    for(const r of [a,c,e]){expect(r.status).toBe("generated");expect(r.body).not.toMatch(/자원|맞서는 힘|연결 정도|효과는 미정|장기 운이 매개|승진|결혼|이직/);}
  });
  it("preserves all six F01 units and F04 independent groups and scoped transition meaning",()=>{
    const p=plan("F01",2027),f=generateYearlyCopy(p);verify(p,f);
    expect(f.status).toBe("generated");expect(f.body).toMatch(/새롭게/);expect(f.body).toMatch(/다시/);expect(f.body).toContain("각자의 몫");
    expect(f.previewScope.groups[0].units).toHaveLength(6);
    const q=plan("F04",2030),r=generateYearlyCopy(q);verify(q,r);
    expect(r.status).toBe("generated");expect(r.previewScope.groups).toHaveLength(3);
    expect(r.body).toContain("별도로");expect(r.traces.every(t=>!t.directConnectionIds.length)).toBe(true);
  });
  it("rejects a missing burden and a forged deferral despite unchanged word count",()=>{
    const p=plan("C",2027),r=generateYearlyCopy(p),bad=structuredClone(r.previewScope);
    const burden=bad.deliveries.find(d=>d.code==="output_consumption")!;
    burden.disposition="deferred";burden.reason="long_term_path_explanation_only";
    expect(validatePreviewScope(p,r.traces,bad)).toContain("preview_source_scope");
    const traces=structuredClone(r.traces);
    for(const t of traces)t.deliveryMeaningIds=t.deliveryMeaningIds?.filter(id=>id!==burden.meaningId);
    const scope=makePreviewScope(p,traces);
    expect(scope.preserved.opportunityBurden).toBe(false);
    expect(validatePreviewScope(p,traces,scope)).toContain("preview_requiredMeaning");
    const c=structuredClone(r.previewScope);c.groups.pop();
    expect(validatePreviewScope(p,r.traces,c)).toContain("preview_source_scope");
  });
  it("never defers specific perspectives, natal restrictions, annual transitions, opposition or subjects",()=>{
    const p=plan("F01",2027);
    for(const m of p.meanings)if(m.code!=="daeun_mediated")expect(mayDefer(m,p)).toBe(false);
    const d=structuredClone(p.meanings.find(m=>m.code==="daeun_mediated")!);d.qualifies=[];
    expect(mayDefer(d,p)).toBe(false);
  });
  it("rejects corrupted source and preserves blocked/no allowlist without fallback",()=>{
    const p=plan("A",2027);p.allowedClaimIds.push("fabricated");expect(generateYearlyCopy(p).status).toBe("invalid_plan");
    const d=plan("D",2027);d.allowedClaimIds=["fabricated"];expect(generateYearlyCopy(d).body).toBeNull();
    const input=original(byId("A").profile as YearlyCalculationProfile,2027);input.normalized.seyun=[];
    const b=buildEvidenceBundle(input),r=generateYearlyCopy(planNarrative(interpretEvidence(b),b));
    expect(r.status).toBe("blocked");expect(r.body).toBeNull();
    const a=actual("A",2027);a.result.semanticJudgment.allowedClaims=[];
    expect(generateYearlyCopy(planNarrative(a.result,a.bundle)).status).toBe("blocked");
  });
  it("preserves judgment, scope, all required meanings and title in 1470 situation combinations",()=>{
    let checked=0;const examples=[],statuses:Record<string,number>={};
    for(const f of fixture.profiles.slice(0,5))for(const year of [2025,2026,2027,2028,2029,2030]){
      const {bundle,result}=actual(f.id,year),base=generateYearlyCopy(planNarrative(result,bundle));
      for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
        const p=planNarrative(result,bundle,{love:love.key,career:career.key}),r=generateYearlyCopy(p);
        verify(p,r);expect(invariant(r)).toEqual(invariant(base));expect(r.title).toBe(base.title);
        statuses[r.status]=(statuses[r.status]??0)+1;
        if(["A","C","E"].includes(f.id)&&year===2027)examples.push({id:f.id,targetYear:year,love:love.key,career:career.key,status:r.status,title:r.title,body:r.body,scenes:r.appliedScenes,characters:r.characters,reasons:r.reasons});
        checked++;
      }
    }
    expect(checked).toBe(1470);
    const dir=process.env.UNLOG_COPY_REPORT_DIR;if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/context-copies.json",JSON.stringify({checked,examples,statuses},null,2));}
  },120000);
});


describe("Phase 1D story clause ownership",()=>{
  it("keeps the authorized generic illustration when no context is specified",()=>{
    const p=plan("A",2025),r=generateYearlyCopy(p);
    const scene=r.appliedScenes.find(s=>s.axis==="activity_and_output"&&!s.context);
    expect(scene).toBeDefined();
    expect(p.scenes).toContainEqual(scene);
    expect(r.body).toContain("작업물을 수정");
    expect(validatePreviewClauses(p,r.traces)).toEqual([]);
  });
  it("distinguishes partial and all-group allocation without inventing a new annual event",()=>{
    for(const id of ["C","E"]){
      const partial=generateYearlyCopy(plan(id,2025)),all=generateYearlyCopy(plan(id,2026));
      expect(partial.body).toContain("일부 활동에서는");
      expect(all.body).toContain("각 활동에서는");
      expect(partial.status).toBe("generated");
      expect(all.status).toBe("generated");
    }
  });
  it("requires actual authored clauses and rejects orphan, duplicate and forged code ownership",()=>{
    const p=plan("C",2025),r=generateYearlyCopy(p);
    const t=r.traces.find(x=>x.previewClauses?.length)!;
    const a=structuredClone(r.traces),b=structuredClone(r.traces),c=structuredClone(r.traces);
    a.find(x=>x.text===t.text)!.previewClauses![0].text="not present in the published sentence";
    b.find(x=>x.text===t.text)!.previewClauses!.pop();
    c.find(x=>x.text===t.text)!.previewClauses![0].codes=[];
    expect(validatePreviewClauses(p,a)).toContain("preview_clause_text");
    expect(validatePreviewClauses(p,b)).toContain("preview_clause_delivery");
    expect(validatePreviewClauses(p,c)).toContain("preview_clause_codes");
  });
  it("distinguishes new and reconnected activity while expressing the cost of both in their own authorized scope",()=>{
    const p=plan("F04",2030),r=generateYearlyCopy(p);
    const clauses=r.traces.flatMap(t=>t.previewClauses??[]);
    expect(clauses.some(c=>c.codes.includes("annual_connection_added")&&c.text.includes("새롭게"))).toBe(true);
    expect(clauses.some(c=>c.codes.includes("existing_structure_reconnected")&&c.text.includes("다시"))).toBe(true);
    expect(clauses.some(c=>c.codes.includes("output_consumption")&&c.codes.includes("resource_commitment_and_capacity")&&c.text.includes("시간")&&c.text.includes("노력"))).toBe(true);
    expect(r.traces.every(t=>!t.directConnectionIds.length)).toBe(true);
    expect(validatePreviewClauses(p,r.traces)).toEqual([]);
  });
});
