import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results",narrative=dir+"/narrative";
const read=p=>JSON.parse(fs.readFileSync(dir+"/"+p+".json","utf8"));
const baseline="7c89ca721ee22231d90acbbbf12368cf27b1e792";
const before=read("quality/before"),after=read("quality/after");
assert.equal(before.length,34);assert.deepEqual(after,before); // includes entire Evidence Bundle and semantic/legacy Interpretation Result
const rows=read("narrative/narrative-plans"),contexts=read("narrative/context-matrix");
assert.equal(rows.length,34);assert.equal(contexts.checked,1470);
const originalRegression=read("phase1b-regression");
assert.equal(originalRegression.unchanged,3990);assert.equal(originalRegression.overallDirectUnchanged,34);assert.equal(originalRegression.structuralChecks,20006);
const counts={single:0,composite:0,parallel:0,limited:0,blocked:0};
const labels={
 resource_commitment_and_capacity:"자원 투입·감당 범위",support_path_for_external_requirements:"외부 요구를 뒷받침하는 지원 경로",
 external_requirements:"외부 요구·책임",activity_to_resource_path:"활동과 자원의 연결",output_consumption:"활동에 따르는 소모",
 shared_resource_allocation:"공유 자원 배분",support_and_peer_basis:"지원과 자기 활동의 기반",
 established_knowledge_support:"기존 지식 활용 지원",selective_knowledge_support:"선별적 지식 지원",
 similar_role_independent_share:"비슷한 역할의 독립적 몫",shared_resource_allocation_perspective:"공유 자원 배분 관점",
 creation_completion_activity:"만들고 완성하는 활동",expression_improvement_activity:"표현하고 개선하는 활동",
 rooted_support_with_activity_resource_path:"통근 지원과 활동·자원 경로",
 support_and_drain_control_context:"지원과 소모·제어가 함께 있는 배경",
 support_under_control_or_drain_context:"소모·제어 환경의 지원",
 support_with_control_direction:"지원과 제어 방향의 병존",
 existing_structure_reconnected:"기존 구조에 연간 연결",annual_connection_added:"새로운 연간 구조 연결(사건 아님)",
 daeun_mediated:"대운 매개",annual_counter_direction:"연간 반대 방향(효력 미확정)"
};
const esc=s=>String(s).replaceAll("|","\\|");
const uniq=a=>[...new Set(a)];
const ids=a=>a.map(s=>labels[s]??s).join(" · ");
const stats=[];
let md="# 운로그 — Phase 1C Narrative Plan 실제 비교\n\n"+
"기준 커밋: "+baseline+"\n\n"+
"아래는 실제 Interpretation Result를 구조화한 내부 설계 항목이다. 제목 및 본문이 아니며 사례별 미래 사건·효력·우열은 판단하지 않는다. 공통 의미는 표현만 한 번 구성하고 각 직접 경로·조건·연결은 JSON에 그대로 남긴다.\n\n";
md+="| 사례 | 연도 | 상태 | 구성 그룹/단위 | 연간 주제·전환 | 배경/세부 관점 |\n|---|---:|---|---|---|---|\n";
for(let i=0;i<rows.length;i++){
 const row=rows[i],a=after[i],p=row.plan,s=a.result.semanticJudgment;
 assert.equal(row.id,a.id);assert.equal(row.targetYear,a.targetYear);assert.equal(p.state,s.coreJudgment.status);counts[p.state]++;
 assert.deepEqual(p.allowedClaimIds,[...s.allowedClaims].sort());
 assert.deepEqual(p.meanings.flatMap(m=>m.claimIds).sort(),[...s.allowedClaims].sort());
 assert.deepEqual(p.prohibitedClaims,s.prohibitedClaims);
 assert.deepEqual(p.natalBackground,s.natalInterpretation);
 assert.equal(p.source.ranking,s.ranking);
 assert.deepEqual(p.groups.map(g=>g.groupId).sort(),s.coreJudgment.groups.map(g=>g.id).sort());
 assert.deepEqual(p.connections.flatMap(c=>c.bindings.map(x=>x.connectionId)).sort(),s.judgmentConnections.map(c=>c.id).sort());
 if(!s.allowedClaims.length){assert.equal(p.titleIntent,null);assert.equal(p.body,null);assert.deepEqual(p.scenes,[]);}
 else {
  assert.equal(p.body.paragraphs.length,2);
  assert.deepEqual(p.body.paragraphs.flatMap(q=>q.expressionIds).sort(),p.expressions.map(e=>e.id).sort());
  assert.equal(new Set(p.expressions.map(e=>e.code)).size,p.expressions.length);
  const mentions=p.expressions.flatMap(e=>[...e.evidenceMentionOriginIds,...e.contextMentionOriginIds]);
  assert.equal(new Set(mentions).size,mentions.length);
 }
 const main=p.body?.paragraphs[0].expressionIds??[],detail=p.body?.paragraphs[1].expressionIds??[];
 md+="| "+row.id+" | "+row.targetYear+" | "+p.state+" | "+p.groups.length+"/"+p.groups.reduce((n,g)=>n+g.units.length,0)+" | "+esc(ids(main)||"허용 의미 없음")+" | "+esc(ids(detail)||"해당 없음")+" |\n";
 stats.push({id:row.id,targetYear:row.targetYear,state:p.state,groups:p.groups.length,units:p.groups.reduce((n,g)=>n+g.units.length,0),claims:p.allowedClaimIds.length,expressionTasks:p.expressions.length,paths:p.pathLedger.length,explicitConnections:p.connections.flatMap(c=>c.bindings).length,uniqueConnectionEdges:p.connections.length,scenePermissions:p.scenes.length,main,detail});
}
assert.deepEqual(counts,{single:0,composite:8,parallel:19,limited:7,blocked:0});
md+="\n## 실제 34개 상세: 그룹·문단·근거\n";
for(const row of rows){
 const p=row.plan,m=new Map(p.meanings.map(x=>[x.id,x])),path=new Map(p.pathLedger.map(x=>[x.id,x.path]));
 const meaning=id=>labels[m.get(id).code]??m.get(id).code;
 const pathsFor=id=>uniq(m.get(id).directPathIds.map(pid=>path.get(pid).memberIds.join(" → "))).join("; ");
 md+="\n### "+row.id+" / "+row.targetYear+" ("+p.state+")\n";
 if(!p.body){md+="- 허용 의미 0개: 제목·본문·생활 장면 구성 없음. 제한 사항: "+p.limitations.join(", ")+"\n";continue;}
 md+="- 제목 의미 방식: "+p.titleIntent.mode+" (새로운 의미 금지)\n";
 md+="- 1문단: "+ids(p.body.paragraphs[0].expressionIds)+"\n";
 md+="- 2문단: "+ids(p.body.paragraphs[1].expressionIds)+"\n";
 md+="- 원국 배경: "+p.natalBackground.strengthLevel+" / 월령 방향 "+p.natalBackground.monthDirection+" (효력 미확정)\n";
 for(const [gi,g] of p.groups.entries()){
  md+="- 그룹 "+(gi+1)+": "+g.mode+" (서술 순서는 중요도 아님)\n";
  for(const u of g.units){
   md+="  - 단위 "+u.unitId+"\n";
   md+="    - 연간 주제: "+u.subjectMeaningIds.map(meaning).join(" · ")+"\n";
   md+="    - 보조 설명: "+u.qualificationMeaningIds.map(meaning).join(" · ")+"\n";
   md+="    - 기존/신규 참여: "+u.transitionMeaningIds.map(meaning).join(" · ")+"\n";
   md+="    - 기회 관점: "+u.perspectives.opportunityMeaningIds.map(meaning).join(" · ")+" / 부담 관점: "+u.perspectives.burdenMeaningIds.map(meaning).join(" · ")+" ("+u.perspectives.relationship+")\n";
   if(["A","C","E"].includes(row.id)&&row.targetYear===2027)
    for(const id of [...u.subjectMeaningIds,...u.qualificationMeaningIds,...u.transitionMeaningIds])md+="    - "+meaning(id)+" / 실제 경로: "+pathsFor(id)+"\n";
  }
 }
 for(const c of p.connections)md+="- 직접 연결: "+c.edge.from+" → "+c.edge.to+" ("+c.edge.effect+", 효력 미확정), 실제 쌍 "+c.bindings.map(b=>b.unitIds.join(" ↔ ")).join("; ")+"\n";
 md+="- 생활 장면 범위(예시만): "+uniq(row.exampleContextScenes.map(s=>s.axis+":"+ (s.context?.scene??s.genericScene))).join(" · ")+"\n";
 md+="- 마무리: "+p.body.paragraphs[1].closingMeaningIds.map(meaning).filter((v,i,a)=>a.indexOf(v)===i).join(" · ")+" (새 의미 금지)\n";
 md+="- 근거 원본 1회 설명 후보 "+p.originLedger.length+"개, 표현 작업 "+p.expressions.length+"개, 중복 설명 생략 기록 "+p.omissions.length+"개. 구체 경로·통근·투출·반대 근거·판단 제한은 JSON 및 원본 Result로 추적.\n";
}
md+="\n## 회귀 요약\n- 원본 Interpretation Result 및 Evidence Bundle 34/34 완전 일치.\n- 사용자 상황 1,470개: 의미 및 판단 구조 유지; 생활 장면 범위만 변경 가능.\n- 기존 운세 3,990개, 기존 종합운 직접 생성 34개, 구조 검사 20,006건 일치.\n- 독립 전문가 검증과 미래 예측 정확성 검증은 별도이며 문장 품질은 다음 단계에서 검수한다.\n";
fs.writeFileSync(narrative+"/narrative-comparison.md",md);
const summary={baseline,compared:34,interpretationIdentical:34,evidenceIdentical:34,counts,contextCombinations:contexts.checked,contextsWithScene:contexts.contextsWithScene,existingReadings:3990,existingDirectOverall:34,structuralChecks:originalRegression.structuralChecks,rows:stats};
fs.writeFileSync(narrative+"/narrative-summary.json",JSON.stringify(summary,null,2));
console.log("PHASE1C_SUMMARY "+JSON.stringify(summary));
