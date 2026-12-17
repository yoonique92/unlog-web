import fs from "node:fs";
import assert from "node:assert/strict";
const root="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(root+"/"+p+".json","utf8"));
const before=read("narrative-baseline/narrative-plans"), after=read("narrative/narrative-plans");
assert.equal(before.length,34);assert.deepEqual(after,before);
assert.deepEqual(read("narrative/context-matrix"),read("narrative-baseline/context-matrix"));
const rows=read("copy/copy-results"),matrix=read("copy/context-copies"),old=read("after-snapshot").rows;
assert.equal(rows.length,34);assert.equal(matrix.checked,1470);
const summary={baseline:"76c1c865a20779364003617a1e774ed0728ac47a",narrativePlansIdentical:34,contextChecks:matrix.checked,statuses:{},issues:{},cases:[]};
let md="# 운로그 Phase 1D 실제 콘텐츠 비교\n\n원문은 실제 CI 실행 출력입니다. needs_review는 길이 또는 Voice/Reading 검증 실패를 숨기지 않은 상태입니다. 정성적 품질과 명리학적 정확성을 자동 검증으로 확정하지 않습니다.\n";
for(const [i,row] of rows.entries()){
 const p=after[i].plan,r=row.copy;assert.equal(row.id,after[i].id);assert.equal(row.targetYear,after[i].targetYear);
 assert.deepEqual(r.allowedClaimIds,p.allowedClaimIds);assert.deepEqual(r.limitations,p.limitations);assert.deepEqual(r.unresolved,p.unresolved);
 summary.statuses[r.status]=(summary.statuses[r.status]??0)+1;
 for(const issue of r.reasons)summary.issues[issue]=(summary.issues[issue]??0)+1;
 summary.cases.push({id:row.id,targetYear:row.targetYear,state:r.source.state,status:r.status,characters:r.characters,reasons:r.reasons,contextualStatus:row.contextual.status,contextualCharacters:row.contextual.characters});
 md+="\n## "+row.id+" / "+row.targetYear+" — "+r.status+"\n\n";
 const legacy=old.find(x=>x.id===row.id&&x.targetYear===row.targetYear&&x.input.career==="employed"&&x.input.love==="married")??old.find(x=>x.id===row.id&&x.targetYear===row.targetYear);
 if(legacy){const copy=legacy.copies[0];md+="**기존 미리보기** ("+legacy.input.career+", "+legacy.input.love+")\n\n"+copy.headline+"\n\n"+copy.body+"\n\n";}
 else md+="기존 미리보기 비교용 원본 행 없음.\n\n";
 md+="**신규 기본 출력** ("+r.characters.title+"/"+r.characters.body+"자)\n\n"+(r.title??"제목 생성 없음")+"\n\n"+(r.body??"본문 생성 없음")+"\n\n";
 if(r.reasons.length)md+="검토 사유: "+r.reasons.join(", ")+"\n\n";
 const c=row.contextual;md+="**직장인·기혼 장면 출력** ("+c.status+", "+c.characters.title+"/"+c.characters.body+"자)\n\n"+(c.title??"제목 생성 없음")+"\n\n"+(c.body??"본문 생성 없음")+"\n\n";
}
md+="\n## A/C/E 사용자 상황별 실제 예시\n";
for(const r of matrix.examples.filter(x=>["student","career_transition","freelance_self_employed"].includes(x.career)&&["dating","married","new_connection"].includes(x.love)))md+="\n### "+r.id+" / "+r.love+" / "+r.career+" ("+r.status+")\n\n"+r.title+"\n\n"+r.body+"\n";
assert.equal(summary.statuses.limited,7);assert.equal((summary.statuses.generated??0)+(summary.statuses.needs_review??0),27);
fs.writeFileSync(root+"/copy/copy-comparison.md",md);fs.writeFileSync(root+"/copy/copy-summary.json",JSON.stringify(summary,null,2));console.log(JSON.stringify(summary.statuses),JSON.stringify(summary.issues));console.log("Phase 1C exact plans and context matrix unchanged; actual outputs captured.");
