import fs from "node:fs";
import assert from "node:assert/strict";
const root="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(root+"/"+p+".json","utf8"));
const before=read("copy-baseline/copy-results"),after=read("copy/copy-results");
const previous=read("copy-baseline/context-copies"),current=read("copy/context-copies");
const plans=read("narrative/narrative-plans"),legacy=read("after-snapshot").rows;
assert.equal(before.length,34);assert.equal(after.length,34);assert.equal(previous.checked,1470);assert.equal(current.checked,1470);
assert.deepEqual(read("narrative-baseline/narrative-plans"),plans);
const summary={baseline:"0a238178b9ff9c344634809397ee83dc48819563",statuses:{before:{},after:{}},issues:{before:{},after:{}},contextExamples:{before:{},after:{}},cases:[]};
const count=(r,k)=>{summary.statuses[k][r.status]=(summary.statuses[k][r.status]??0)+1;for(const e of r.reasons)summary.issues[k][e]=(summary.issues[k][e]??0)+1;};
const rows=[];
let md="# 운로그 Phase 1D 콘텐츠 품질 개선 실제 비교\n\n기준 원본과 개선 원본을 동일 CI에서 직접 실행한 출력입니다. 모든 제목·본문은 엔진 출력 그대로이며, needs_review는 미해결 검사를 숨기지 않습니다. 자동 검증은 정성 품질·미래 예측의 검증과 다릅니다.\n";
for(let i=0;i<after.length;i++){
 const a=before[i],b=after[i],p=plans[i].plan;
 assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);
 for(const kind of ["copy","contextual"]){
  for(const field of ["source","allowedClaimIds","prohibitedClaims","limitations","unresolved","omissions","excluded","unexpressedMeaningIds"])assert.deepEqual(a[kind][field],b[kind][field]);
  assert.deepEqual(b[kind].unexpressedMeaningIds,[]);
 }
 count(a.copy,"before");count(b.copy,"after");
 if(a.copy.status==="generated")assert.equal(b.copy.status,"generated",b.id+" "+b.targetYear+" newly failed content validation");
 const original=legacy.find(x=>x.id===b.id&&x.targetYear===b.targetYear&&x.input.career==="employed"&&x.input.love==="married")??legacy.find(x=>x.id===b.id&&x.targetYear===b.targetYear);
 const service=original?{input:original.input,copy:original.copies[0]}:null;
 rows.push({id:b.id,targetYear:b.targetYear,before:a,after:b,service});
 summary.cases.push({id:b.id,targetYear:b.targetYear,state:b.copy.source.state,beforeStatus:a.copy.status,afterStatus:b.copy.status,before:a.copy.characters,after:b.copy.characters,reasons:b.copy.reasons,contextualAfter:b.contextual.characters,contextualStatus:b.contextual.status});
 md+="\n## "+b.id+" / "+b.targetYear+" — "+a.copy.status+" → "+b.copy.status+"\n\n";
 if(service)md+="**기존 서비스 ("+service.input.career+", "+service.input.love+")**\n\n"+service.copy.headline+"\n\n"+service.copy.body+"\n\n";
 for(const [label,r] of [["최초 Phase 1D",a.copy],["개선 Phase 1D",b.copy],["최초 직장인·기혼",a.contextual],["개선 직장인·기혼",b.contextual]])md+="**"+label+" ("+r.characters.title+"/"+r.characters.body+"자, "+r.status+")**\n\n"+(r.title??"제목 없음")+"\n\n"+(r.body??"본문 없음")+"\n\n"+(r.reasons.length?"검토 사유: "+r.reasons.join(", ")+"\n\n":"");
}
assert.equal(summary.statuses.after.limited,7);
assert.equal((summary.statuses.after.generated??0)+(summary.statuses.after.needs_review??0),27);
assert.equal(previous.examples.length,current.examples.length);
const examples=current.examples.map((b,i)=>{const a=previous.examples[i];for(const k of ["id","targetYear","love","career"])assert.equal(a[k],b[k]);for(const [key,r] of [["before",a],["after",b]])summary.contextExamples[key][r.status]=(summary.contextExamples[key][r.status]??0)+1;return {before:a,after:b};});
md+="\n## A·C·E 사용자 상황별 실제 출력\n";
for(const {before:a,after:b} of examples.filter(x=>["student","employed","freelance_self_employed","career_transition"].includes(x.after.career)&&["dating","married","new_connection"].includes(x.after.love)))md+="\n### "+b.id+" / "+b.love+" / "+b.career+"\n\n**최초** ("+a.status+")\n\n"+a.title+"\n\n"+a.body+"\n\n**개선** ("+b.status+")\n\n"+b.title+"\n\n"+b.body+"\n";
fs.writeFileSync(root+"/copy/content-quality-comparison.md",md);
fs.writeFileSync(root+"/copy/content-quality-results.json",JSON.stringify(rows,null,2));
fs.writeFileSync(root+"/copy/content-quality-context.json",JSON.stringify({checked:current.checked,examples},null,2));
fs.writeFileSync(root+"/copy/content-quality-summary.json",JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary.statuses),JSON.stringify(summary.issues),JSON.stringify(summary.contextExamples));
