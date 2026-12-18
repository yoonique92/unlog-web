import { describe,it,expect } from "vitest";
import {mkdirSync,writeFileSync} from "node:fs";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {planNarrative} from "../narrativePlanner";
// Keep the complete pre-B scope tests as the exact full-scope reference regression.
import {generateFullScopeReferenceCopy as generateYearlyCopy} from "../copyGenerator";
import type {NarrativePlan,NarrativeContext} from "../narrativePlanTypes";
import type {CopyResult} from "../copyResultTypes";
import type {YearlyCalculationProfile} from "../../yearly/types";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";

const sorted=(s:readonly string[])=>[...s].sort();
const unique=(s:readonly string[])=>sorted([...new Set(s)]);
const byId=(id:string)=>fixture.profiles.find(r=>r.id===id)!;
function actual(id:string,year:number){
  const bundle=buildEvidenceBundle(original(byId(id).profile as YearlyCalculationProfile,year));
  return {bundle,result:interpretEvidence(bundle)};
}
function plan(id:string,year:number,context:NarrativeContext={}){
  const {bundle,result}=actual(id,year);return planNarrative(result,bundle,context);
}
function verify(p:NarrativePlan,r:CopyResult){
  expect(r.status).not.toBe("invalid_plan");
  expect(r.allowedClaimIds).toEqual(p.allowedClaimIds);
  expect(r.prohibitedClaims).toEqual(p.prohibitedClaims);
  expect(r.limitations).toEqual(p.limitations);
  expect(r.unresolved).toEqual(p.unresolved);
  expect(r.omissions).toEqual(p.omissions);
  expect(r.source.ranking).toEqual(p.source.ranking);
  if(!p.body){
    expect(r.title).toBeNull();expect(r.body).toBeNull();expect(r.traces).toEqual([]);
    expect(r.status).toBe(p.state);return;
  }
  expect(r.title).not.toBeNull();expect(r.body).toBe(r.paragraphs.join("\n\n"));
  expect(r.paragraphs).toHaveLength(2);expect(r.unexpressedMeaningIds).toEqual([]);
  expect(r.characters.title).toBe(Array.from(r.title!).length);expect(r.characters.body).toBe(Array.from(r.body!).length);
  const emitted=r.traces.filter(t=>t.role==="annual_flow"||t.role==="qualification");
  expect(sorted(emitted.flatMap(t=>t.expressionIds))).toEqual(sorted(p.expressions.map(e=>e.id)));
  expect(unique(emitted.flatMap(t=>t.meaningIds))).toEqual(sorted(p.meanings.map(m=>m.id)));
  expect(unique(emitted.flatMap(t=>t.claimIds))).toEqual(sorted(p.allowedClaimIds));
  expect(sorted(emitted.flatMap(t=>[...t.evidenceMentionOwnerOriginIds,...t.contextMentionOwnerOriginIds]))).toEqual(sorted(p.originLedger.map(o=>o.originId)));
  for(const t of emitted){
    expect(r.paragraphs[t.paragraph-1]).toContain(t.text);
    expect(t.meaningIds.every(id=>p.meanings.some(m=>m.id===id))).toBe(true);
    expect(unique(t.directPathIds)).toEqual(unique(p.meanings.filter(m=>t.meaningIds.includes(m.id)).flatMap(m=>m.directPathIds)));
    expect(t.scenes.every(s=>p.scenes.some(x=>JSON.stringify(s)===JSON.stringify(x)))).toBe(true);
    expect(t.directConnectionIds.every(id=>p.connections.some(c=>c.bindings.some(b=>b.connectionId===id&&b.unitIds.every(u=>t.unitIds.includes(u)))))).toBe(true);
  }
  expect(new Set(r.appliedScenes.map(s=>s.context?.scene)).size).toBe(r.appliedScenes.length);
  expect(sorted([...r.appliedScenes.map(s=>s.meaningId),...r.omittedScenes.map(s=>s.scene.meaningId)])).toEqual(sorted(p.scenes.map(s=>s.meaningId)));
  expect(p.titleIntent!.groups.every(g=>g.subjectMeaningIds.every(id=>r.traces[0].meaningIds.includes(id)))).toBe(true);
  if(r.status==="generated"){
    expect(r.validation.errors).toEqual([]);expect(r.validation.voiceIssues).toEqual([]);
    expect(r.characters.title).toBeGreaterThanOrEqual(25);expect(r.characters.title).toBeLessThanOrEqual(40);
    expect(r.characters.body).toBeGreaterThanOrEqual(180);expect(r.characters.body).toBeLessThanOrEqual(250);
  }else{
    expect(r.status).toBe("needs_review");expect(r.reasons.length).toBeGreaterThan(0);
    expect(r.title!.length).toBeGreaterThan(0);expect(r.body!.length).toBeGreaterThan(0);
  }
  expect(r.validation.qualitativeReview).toBe("required_not_certified");
}
function invariant(r:CopyResult){
  return {source:r.source,allowedClaimIds:r.allowedClaimIds,prohibitedClaims:r.prohibitedClaims,limitations:r.limitations,unresolved:r.unresolved,omissions:r.omissions,excluded:r.excluded,
    traces:r.traces.map(({text,scenes,...t})=>t),integrated:r.integrated,unexpressedMeaningIds:r.unexpressedMeaningIds};
}
describe("Phase 1D isolated actual copy contract",()=>{
  it("generates all 34 actual results with full trace and without mutation, including length failures",()=>{
    const rows=[];
    for(const row of fixture.profiles)for(const year of row.id.startsWith("F")?[row.targetYear]:[2025,2026,2027,2028,2029,2030]){
      const {bundle,result}=actual(row.id,year),p=planNarrative(result,bundle),before=JSON.stringify(p);
      const copy=generateYearlyCopy(p);verify(p,copy);
      expect(copy.reasons).not.toContain("repeated_ending");
      expect(generateYearlyCopy(structuredClone(p))).toEqual(copy);
      expect(JSON.stringify(p)).toBe(before);
      const ctx=planNarrative(result,bundle,{career:"employed",love:"married"}),contextual=generateYearlyCopy(ctx);
      verify(ctx,contextual);expect(invariant(contextual)).toEqual(invariant(copy));
      rows.push({id:row.id,targetYear:year,copy,contextual});
    }
    expect(rows).toHaveLength(34);
    expect(rows.filter(r=>r.copy.source.state==="composite")).toHaveLength(8);
    expect(rows.filter(r=>r.copy.source.state==="parallel")).toHaveLength(19);
    expect(rows.filter(r=>r.copy.status==="limited")).toHaveLength(7);
    const dir=process.env.UNLOG_FULL_SCOPE_REFERENCE_REPORT_DIR;
    if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/copy-results.json",JSON.stringify(rows,null,2));}
  },120000);
  it("preserves material A C E differences in the actual text, not just IDs",()=>{
    const a=generateYearlyCopy(plan("A",2027)),c=generateYearlyCopy(plan("C",2027)),e=generateYearlyCopy(plan("E",2027));
    expect(a.body).toContain("부담이나 제약");expect(a.body).toContain("골라");expect(a.body).not.toContain("함께 쓸 자원");
    expect(c.body).toContain("익힌 지식");expect(c.body).toContain("기반");expect(c.body).toContain("각자의 몫");expect(c.body).toContain("새로");expect(c.body).toContain("다시");
    expect(e.body).toContain("힘을 얻고 쓰거나 제한받는");expect(e.body).toMatch(/만들(?:어|고) 완성/);expect(e.body).toContain("함께 쓸 자원");
    expect(new Set([a.title,c.title,e.title]).size).toBe(3);
    expect(c.paragraphs[1]).toContain("각자의 몫");expect(e.paragraphs[1]).toContain("함께 쓸 자원");
    expect([a,c,e].every(r=>r.status==="generated")).toBe(true);
  });
  it("retains distinct parallel scopes, direct pairs only and no forced single core",()=>{
    const p=plan("F04",2030),r=generateYearlyCopy(p);verify(p,r);
    expect(p.groups).toHaveLength(3);expect(r.traces.every(t=>!t.directConnectionIds.length)).toBe(true);
    expect(r.traces[0].groupIds).toHaveLength(3);
    const q=plan("F01",2027),c=generateYearlyCopy(q);verify(q,c);
    expect(q.groups[0].units).toHaveLength(6);
  });
  it("uses authored connected prose and scopes each opportunity/burden to actual paths",()=>{
    for(const id of ["A","C","E"]){
      const p=plan(id,2027),r=generateYearlyCopy(p);verify(p,r);
      expect(r.body).toMatch(/시간과 노력/);
      expect(r.body).toMatch(/감당할 범위/);
      expect(r.body).toMatch(/맞서는 힘/);
      expect(r.body).not.toMatch(/제약 방향|장기 운이 매개|공동 몫|효과는 미정|활동·자원의 관계|기존 구조의 재연결|반대 방향|쪽은|읽혀요/);
      expect(r.integrated.some(t=>t.scope==="same_path_perspectives")).toBe(true);
      for(const integrated of r.integrated.filter(t=>t.scope==="same_path_perspectives")){
        expect(p.groups.some(g=>g.units.some(u=>u.perspectives.samePathPairs.some(pair=>integrated.meaningIds.length===2&&integrated.meaningIds.includes(pair.opportunityMeaningId)&&integrated.meaningIds.includes(pair.burdenMeaningId))))).toBe(true);
      }
    }
  });
  it("separates existing and new participation without promoting an independent group",()=>{
    const p=plan("F01",2027),r=generateYearlyCopy(p);verify(p,r);
    expect(r.body).toMatch(/새로 나타날 수/);expect(r.body).toMatch(/다시 이어질 수/);
    expect(r.body).toContain("각자의 몫");expect(r.body).toMatch(/골라 쓸/);
    const transitions=p.expressions.filter(e=>e.role==="annual_transition");
    for(const e of transitions)expect(r.traces.filter(t=>t.role!=="title_summary"&&t.expressionIds.includes(e.id))).toHaveLength(1);
    const independent=generateYearlyCopy(plan("F04",2030));
    expect(independent.traces.every(t=>!t.directConnectionIds.length)).toBe(true);
  });
  it("uses a permitted scene as illustration, and optional scene compression never loses mandatory meanings",()=>{
    const neutral=generateYearlyCopy(plan("A",2027)),student=generateYearlyCopy(plan("A",2027,{career:"student"}));
    expect(student.body).not.toBe(neutral.body);expect(student.body).toMatch(/학업|과제/);
    expect(invariant(student)).toEqual(invariant(neutral));
    for(const id of ["C","E"]){
      const p=plan(id,2027,{career:"employed",love:"married"}),r=generateYearlyCopy(p);
      verify(p,r);expect(invariant(r)).toEqual(invariant(generateYearlyCopy(plan(id,2027))));
      expect(r.appliedScenes.every(s=>s.mode==="illustrative_only_not_event")).toBe(true);
    }
  });
  it("fails closed for corrupted allowlist, expression, path, title, or restricted payload",()=>{
    const base=plan("A",2027);
    const p=structuredClone(base);p.allowedClaimIds.push("fabricated");expect(generateYearlyCopy(p).status).toBe("invalid_plan");
    const q=structuredClone(base);q.expressions[0]={...q.expressions[0],bindingIds:["fabricated"]};expect(generateYearlyCopy(q).body).toBeNull();
    const k=structuredClone(base);k.meanings[0]={...k.meanings[0],directPathIds:["fabricated"]};expect(generateYearlyCopy(k).title).toBeNull();
    const t=structuredClone(base);t.titleIntent!.groups[0].subjectMeaningIds=[];expect(generateYearlyCopy(t).status).toBe("invalid_plan");
    const d=plan("D",2027);d.allowedClaimIds=["fabricated"];expect(generateYearlyCopy(d).status).toBe("invalid_plan");
  });
  it("blocked missing annual and no-allowlist never generate fallback text",()=>{
    const input=original(byId("A").profile as YearlyCalculationProfile,2027);input.normalized.seyun=[];
    const bundle=buildEvidenceBundle(input),result=interpretEvidence(bundle),p=planNarrative(result,bundle);
    const r=generateYearlyCopy(p);expect(r.status).toBe("blocked");expect(r.body).toBeNull();expect(r.title).toBeNull();
    const a=actual("A",2027);a.result.semanticJudgment.allowedClaims=[];
    expect(generateYearlyCopy(planNarrative(a.result,a.bundle)).status).toBe("blocked");
  });
  it("reports overlength verbatim and retains all authorized expressions",()=>{
    const p=plan("F01",2027),r=generateYearlyCopy(p);verify(p,r);
    expect(r.status).toBe("needs_review");expect(r.validation.errors).toContain("body_length");
    expect(r.characters.body).toBeGreaterThan(250);expect(r.unexpressedMeaningIds).toEqual([]);
  });
  it("preserves judgment and source trace in all 1470 situation combinations",()=>{
    let checked=0;const exampleRows=[];
    for(const row of fixture.profiles.slice(0,5))for(const year of [2025,2026,2027,2028,2029,2030]){
      const {bundle,result}=actual(row.id,year),base=generateYearlyCopy(planNarrative(result,bundle));
      for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
        const p=planNarrative(result,bundle,{love:love.key,career:career.key}),r=generateYearlyCopy(p);
        expect(invariant(r)).toEqual(invariant(base));
        expect(r.title).toBe(base.title);
        expect(r.appliedScenes.every(s=>p.scenes.some(x=>JSON.stringify(s)===JSON.stringify(x)))).toBe(true);
        expect(new Set(r.appliedScenes.map(s=>s.context?.scene)).size).toBe(r.appliedScenes.length);
        expect(r.appliedScenes.filter(s=>s.context?.dimension==="love").every(s=>s.axis==="shared_allocation")).toBe(true);
        if(row.id==="A"||row.id==="C"||row.id==="E")if(year===2027)exampleRows.push({id:row.id,targetYear:year,love:love.key,career:career.key,status:r.status,title:r.title,body:r.body,scenes:r.appliedScenes,characters:r.characters,reasons:r.reasons});
        checked++;
      }
    }
    expect(checked).toBe(1470);
    const dir=process.env.UNLOG_FULL_SCOPE_REFERENCE_REPORT_DIR;if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/context-copies.json",JSON.stringify({checked,examples:exampleRows},null,2));}
  },120000);
});
