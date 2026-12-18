import fs from "node:fs";
import assert from "node:assert/strict";
const root="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(root+"/"+p+".json","utf8"));
const before=read("copy-baseline/copy-results"),after=read("copy/copy-results");
const plans=read("narrative/narrative-plans"),priorMatrix=read("copy-baseline/context-copies"),matrix=read("copy/context-copies");
assert.equal(before.length,34);assert.equal(after.length,34);
assert.equal(priorMatrix.checked,1470);assert.equal(matrix.checked,1470);
assert.deepEqual(plans,read("narrative-baseline/narrative-plans"));
const summary={baseline:"7bb01754170e612dd6d8b341cde7f38bc8588443",statuses:{before:{},after:{}},issues:{before:{},after:{}},dispositions:{},caseRows:[],contextStatuses:matrix.statuses};
const count=(r,k)=>{summary.statuses[k][r.status]=(summary.statuses[k][r.status]??0)+1;for(const e of r.reasons)summary.issues[k][e]=(summary.issues[k][e]??0)+1;};
const rows=[];
let md="# Phase 1D B — 실제 CI 기준점·개선 결과\n\n모든 엔진 출력은 실제 소스 실행 결과이며 수동 목표 예시와 다릅니다. 정성 품질은 별도 검수 대상입니다.\n";
for(let i=0;i<after.length;i++){
  const a=before[i],b=after[i],p=plans[i].plan;
  assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);
  for(const kind of ["copy","contextual"]){
    for(const field of ["source","allowedClaimIds","prohibitedClaims","limitations","unresolved","omissions","excluded","unexpressedMeaningIds"])assert.deepEqual(a[kind][field],b[kind][field]);
    const s=b[kind].previewScope;
    assert.equal(s.version,"UNLOG_FREE_PREVIEW_SCOPE_V1");
    assert.deepEqual(s.groups,p.groups);assert.deepEqual(s.connections,p.connections);assert.deepEqual(s.originLedger,p.originLedger);
    assert.deepEqual(s.limitations,p.limitations);assert.deepEqual(s.unresolved,p.unresolved);assert.equal(s.ranking,p.source.ranking);
    assert(Object.values(s.preserved).every(Boolean));
    assert.equal(s.deliveries.length,p.meanings.length);
    for(const d of s.deliveries){
      const m=p.meanings.find(m=>m.id===d.meaningId);assert(m);
      assert.deepEqual(d.claimIds,m.claimIds);assert.deepEqual(d.directPathIds,m.directPathIds);
      if(d.disposition==="deferred"){assert.equal(m.code,"daeun_mediated");assert.deepEqual(d.deferredSource,m);assert.equal(d.sentenceIndices.length,0);}
      else{assert(["direct","compressed"].includes(d.disposition));assert.equal(d.sentenceIndices.length,1);assert(b[kind].traces[d.sentenceIndices[0]].deliveryMeaningIds.includes(d.meaningId));}
    }
  }
  count(a.copy,"before");count(b.copy,"after");
  if(a.copy.status==="generated")assert.equal(b.copy.status,"generated");
  for(const d of b.copy.previewScope.deliveries)summary.dispositions[d.disposition]=(summary.dispositions[d.disposition]??0)+1;
  summary.caseRows.push({id:b.id,targetYear:b.targetYear,state:b.copy.source.state,beforeStatus:a.copy.status,afterStatus:b.copy.status,before:a.copy.characters,after:b.copy.characters,reasons:b.copy.reasons,contextualStatus:b.contextual.status,contextualCharacters:b.contextual.characters,deferred:b.copy.previewScope.deliveries.filter(d=>d.disposition==="deferred").length});
  rows.push({id:b.id,targetYear:b.targetYear,before:a,after:b});
  md+="\n## "+b.id+" / "+b.targetYear+" ("+a.copy.status+" → "+b.copy.status+")\n\n";
  for(const [label,r] of [["1차 개선 실제",a.copy],["2차 B 실제",b.copy],["2차 B 직장인·기혼",b.contextual]])md+="**"+label+" ("+r.characters.title+"/"+r.characters.body+"자, "+r.status+")**\n\n"+(r.title??"제목 없음")+"\n\n"+(r.body??"본문 없음")+"\n\n"+(r.reasons.length?"사유: "+r.reasons.join(", ")+"\n\n":"");
}
assert.equal(summary.statuses.after.generated,27);assert.equal(summary.statuses.after.limited,7);
const examples=matrix.examples.map((b,i)=>{const a=priorMatrix.examples[i];for(const k of ["id","targetYear","love","career"])assert.equal(a[k],b[k]);return {before:a,after:b};});
fs.writeFileSync(root+"/copy/preview-scope-comparison.md",md);
fs.writeFileSync(root+"/copy/preview-scope-results.json",JSON.stringify(rows,null,2));
fs.writeFileSync(root+"/copy/preview-scope-context.json",JSON.stringify({checked:matrix.checked,statuses:matrix.statuses,examples},null,2));
fs.writeFileSync(root+"/copy/preview-scope-summary.json",JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary.statuses),JSON.stringify(summary.dispositions),JSON.stringify(summary.contextStatuses));
