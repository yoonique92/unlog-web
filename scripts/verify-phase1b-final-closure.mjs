import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results/quality",read=p=>JSON.parse(fs.readFileSync(dir+"/"+p+".json","utf8"));
const before=read("closure-before"),after=read("after");
assert.equal(before.length,34);assert.equal(after.length,34);
const D="natal.day.stem",uniq=xs=>[...new Set(xs)].sort();
const claimKey=c=>JSON.stringify([c.unitId,c.code,c.pathReferences]);
const interactionKey=t=>JSON.stringify([t.unitId,t.ruleId,t.pathKey]);
const j01Audit=[],j03Audit=[],rows=[];
const knownJ03=new Set(["A|2028|R16|annual.stem>daeun.stem>natal.day.stem","A|2030|R16|annual.branch>daeun.stem>natal.day.stem","B|2026|R18|natal.day.stem>natal.day.branch>annual.branch","B|2027|R18|natal.day.stem>natal.day.branch>annual.stem","C|2025|R18|natal.day.stem>natal.day.branch>annual.branch","C|2025|R18|natal.day.stem>natal.year.branch>annual.branch","C|2026|R18|natal.day.stem>natal.day.branch>annual.stem","C|2026|R18|natal.day.stem>natal.year.branch>annual.stem"]);
const observedJ03=new Set();
let j01Checked=0,j03Checked=0,addedAnalogues=0;
for(let i=0;i<before.length;i++){
 const a=before[i],b=after[i];assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);
 const {semanticJudgment:old,...oldLegacy}=a.result,{semanticJudgment:s,...newLegacy}=b.result;
 assert.deepEqual(a.bundle,b.bundle);assert.deepEqual(oldLegacy,newLegacy);
 assert.deepEqual(s.natalInterpretation,old.natalInterpretation);
 assert.deepEqual(s.claims.filter(c=>c.criterion==="J02"),old.claims.filter(c=>c.criterion==="J02"));
 assert.deepEqual(s.judgmentConnections,old.judgmentConnections);
 const groupShape=x=>({...x.coreJudgment,groups:x.coreJudgment.groups.map(({claimIds,...g})=>g)});
 assert.deepEqual(groupShape(s),groupShape(old));assert.equal(s.ranking,old.ranking);
 assert.deepEqual(s.limitations,old.limitations);assert.deepEqual(s.prohibitedClaims,old.prohibitedClaims);
 const oldJ01=new Map(old.claims.filter(c=>c.criterion==="J01").map(c=>[claimKey(c),c]));
 const newJ01=s.claims.filter(c=>c.criterion==="J01");
 assert.deepEqual(uniq(newJ01.map(claimKey)),uniq([...oldJ01.keys()]));
 const members=new Map(b.bundle.members.map(m=>[m.id,m])),facts=new Map(b.bundle.facts.filter(f=>f.status==="known").map(f=>[f.id,f]));
 const known=m=>!!m&&facts.get(m.id)?.value===m.symbol&&facts.get(m.id).memberIds.includes(m.id)&&(m.id===D||!!m.tenGod&&facts.get(m.id+".tenGod")?.value===m.tenGod&&facts.get(m.id+".tenGod").memberIds.includes(m.id));
 const carrier=m=>m.scope==="natal"&&m.kind==="hidden"&&m.role==="main"?"natal."+m.position+".branch":m.originId;
 const edges=new Set(b.bundle.elementEdges.map(e=>JSON.stringify([e.from,e.to,e.effect])));
 const paths=new Map(b.result.findings.flatMap(f=>f.paths.map(p=>[f.id+"|"+p.memberIds.join(">"),p])));
 const allMatches=new Map([...b.bundle.rootMatches,...b.bundle.exposureMatches].map(m=>[m.id,m]));
 for(const c of newJ01){
  j01Checked++;
  const prev=oldJ01.get(claimKey(c));assert.equal(c.status,prev.status);assert.equal(c.effect,"not_determined");assert.deepEqual(c.limitations,prev.limitations);
  const ps=c.pathReferences.map(ref=>paths.get(ref.findingId+"|"+ref.pathKey));
  const direct=uniq(ps.flatMap(p=>p.memberIds)),directFacts=uniq(ps.flatMap(p=>p.factIds));
  assert.deepEqual(c.memberIds,direct);assert.deepEqual(c.factIds,directFacts);
  const e=c.j01Evidence;assert.equal(e.backgroundRef,"natalInterpretation");
  assert.ok(e.conditionMemberIds.every(id=>known(members.get(id))&&members.get(id).scope==="natal"));
  assert.ok([...e.conditionFactIds,...e.relatedMatchFactIds].every(id=>facts.has(id)));
  const carrierSet=new Set(direct.filter(id=>id!==D).map(id=>carrier(members.get(id))));
  for(const id of c.matchIds)assert.ok(allMatches.get(id).memberIds.some(mid=>mid!==D&&carrierSet.has(carrier(members.get(mid)))));
  assert.ok(e.counterPaths.every(p=>p.memberIds.some(id=>id!==D&&direct.includes(id))&&p.edges.every(z=>edges.has(JSON.stringify([z.from,z.to,z.effect])))));
  if(c.code==="support_and_drain_control_context"&&!direct.some(id=>s.natalInterpretation.drainControlMemberIds.includes(id))){
   assert.ok(s.natalInterpretation.drainControlMemberIds.every(id=>e.conditionMemberIds.includes(id)&&prev.memberIds.includes(id)&&!c.memberIds.includes(id)));
   j01Audit.push({id:b.id,year:b.targetYear,unitId:c.unitId,code:c.code,oldClaim:prev,newClaim:c,backgroundDrain:s.natalInterpretation.drainControlMemberIds});
  }
 }
 const oldInteractions=new Map(old.annualInteraction.map(t=>[interactionKey(t),t]));
 assert.deepEqual(uniq(s.annualInteraction.map(interactionKey)),uniq([...oldInteractions.keys()]));
 for(const t of s.annualInteraction){
  j03Checked++;
  const prev=oldInteractions.get(interactionKey(t)),p=paths.get(t.ruleId+"|"+t.pathKey);
  assert.deepEqual(t.memberIds,prev.memberIds);assert.deepEqual(t.annualAnchorIds,prev.annualAnchorIds);assert.deepEqual(t.counterPaths,prev.counterPaths);
  assert.deepEqual(t.tags.filter(x=>x!=="existing_structure_reconnected"&&x!=="annual_connection_added"),prev.tags.filter(x=>x!=="existing_structure_reconnected"&&x!=="annual_connection_added"));
  // Independent exhaustive same-exact-subtype, actual visible nonannual replacement.
  const choices=p.memberIds.map(id=>{const m=members.get(id);return m.scope!=="annual"?[m]:[...members.values()].filter(n=>n.scope!=="annual"&&n.kind!=="hidden"&&n.id!==D&&n.tenGod===m.tenGod&&known(n));});
  const expected=new Set();
  function visit(ms,j){
   if(j<choices.length){for(const m of choices[j])visit([...ms,m],j+1);return;}
   if(!ms.every(known)||new Set(ms.map(carrier)).size!==ms.length)return;
   const map=new Map(p.memberIds.map((id,k)=>[id,ms[k].id]));
   const es=p.edges.map(e=>[map.get(e.from),map.get(e.to),e.effect]);
   if(es.every(e=>edges.has(JSON.stringify(e))))expected.add(JSON.stringify([ms.map(m=>m.id),es]));
  }
  visit([],0);
  const signature=q=>JSON.stringify([q.memberIds,q.edges.map(e=>[e.from,e.to,e.effect])]);
  assert.deepEqual([...new Set(t.backgroundAnalogues.map(signature))].sort(),[...expected].sort());
  assert.ok(t.backgroundAnalogues.every(q=>!q.annualAnchorIds.length));
  assert.equal(t.tags.includes("existing_structure_reconnected"),expected.size>0);
  assert.equal(t.tags.includes("annual_connection_added"),expected.size===0);
  assert.ok(prev.backgroundAnalogues.every(q=>expected.has(signature(q))));
  addedAnalogues+=t.backgroundAnalogues.length-prev.backgroundAnalogues.length;
  if(prev.tags.includes("annual_connection_added")&&t.tags.includes("existing_structure_reconnected")){
   observedJ03.add([b.id,b.targetYear,t.ruleId,t.pathKey].join("|"));
   j03Audit.push({id:b.id,year:b.targetYear,ruleId:t.ruleId,pathKey:t.pathKey,old:prev,new:t});
  }
 }
 assert.equal(s.claims.length,old.claims.length);
 assert.equal(s.allowedClaims.length,old.allowedClaims.length);
 rows.push({id:b.id,year:b.targetYear,status:s.coreJudgment.status,groups:s.coreJudgment.groups.map(g=>g.unitIds.length),claims:s.claims.length,allowed:s.allowedClaims.length,connections:s.judgmentConnections.length,j01Codes:uniq(newJ01.map(c=>c.code)),j03Tags:uniq(s.annualInteraction.flatMap(t=>t.tags))});
}
assert.equal(j01Audit.length,7);
assert.deepEqual([...observedJ03].sort(),[...knownJ03].sort());
const summary={baseline:"52844b2660fb65b40886ff034fe8e54f2473126f",compared:34,bundlesIdentical:34,legacyIdentical:34,j02Identical:34,j04ShapeAndConnectionsIdentical:34,natalConditionsIdentical:34,j01Checked,j03Checked,j01AuditCases:j01Audit.length,j03AuditCases:j03Audit.length,additionalBackgroundAnalogues:addedAnalogues,rows};
fs.writeFileSync(dir+"/final-closure-review.json",JSON.stringify({summary,j01Audit,j03Audit},null,2));
console.log("PHASE1B_FINAL_CLOSURE "+JSON.stringify(summary));
