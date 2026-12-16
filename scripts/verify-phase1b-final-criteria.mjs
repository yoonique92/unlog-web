import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results/quality",read=p=>JSON.parse(fs.readFileSync(dir+"/"+p+".json","utf8"));
const before=read("before"),after=read("after");
assert.equal(before.length,34);assert.equal(after.length,34);
const rows=[];
for(let i=0;i<before.length;i++){
 const a=before[i],b=after[i],{semanticJudgment:s,...legacy}=b.result;
 assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);
 assert.deepEqual(a.bundle,b.bundle);assert.deepEqual(legacy,a.result);
 assert.deepEqual(s.criteria,["J01","J02","J03","J04"]);
 const eligible=b.result.handoff.eligibleUnitIds;
 const unitIds=s.coreJudgment.groups.flatMap(g=>g.unitIds);
 if(["single","composite","parallel"].includes(s.coreJudgment.status))assert.deepEqual(unitIds.sort(),[...eligible].sort());
 else assert.equal(s.allowedClaims.length,0);
 assert.equal(new Set(unitIds).size,unitIds.length);
 const facts=new Map(b.bundle.facts.filter(f=>f.status==="known").map(f=>[f.id,f]));
 const matches=[...b.bundle.rootMatches,...b.bundle.exposureMatches];
 for(const c of s.claims){
  assert.ok(c.factIds.length&&c.factIds.every(id=>facts.has(id)));
  assert.ok(c.ruleIds.every(id=>b.result.appliedRuleIds.includes(id)));
  assert.ok(c.matchIds.every(id=>matches.some(m=>m.id===id)));
  assert.ok(c.relationGroupIds.every(id=>b.result.temporal.relationGroups.some(g=>g.id===id)));
  assert.ok(c.originIds.every(id=>b.bundle.facts.some(f=>f.originIds.includes(id))||matches.some(m=>m.originIds.includes(id))));
  assert.equal(c.effect,"not_determined");
 }
 for(const c of s.judgmentConnections){
  assert.ok(c.path.annualAnchorIds.length);
  assert.ok(b.bundle.elementEdges.some(e=>e.from===c.edge.from&&e.to===c.edge.to&&e.effect===c.edge.effect));
  assert.ok(c.factIds.every(id=>facts.has(id)));
  assert.equal(c.effect,"not_determined");
 }
 for(const a of s.annualInteraction)for(const p of a.backgroundAnalogues)assert.equal(p.annualAnchorIds.length,0);
 const codes=[...new Set(s.claims.map(c=>c.code))].sort();
 rows.push({id:b.id,year:b.targetYear,oldReadiness:a.result.handoff.readiness,status:s.coreJudgment.status,ranking:s.ranking,claims:s.claims.length,allowed:s.allowedClaims.length,groups:s.coreJudgment.groups.length,connections:s.judgmentConnections.length,codes,semanticJudgment:s});
}
const counts=(xs,k)=>Object.fromEntries([...new Set(xs.map(k))].sort().map(s=>[s,xs.filter(x=>k(x)===s).length]));
const matrix=rows.filter(r=>!r.id.startsWith("F"));
const summary={baseline:"6ac1cfca2da56d0bea4c8613b72a3bb26615ba07",compared:34,legacyResultIdentical:34,bundleIdentical:34,before:counts(matrix,r=>r.oldReadiness),after:counts(matrix,r=>r.status),rank:counts(matrix,r=>r.ranking),matrix:matrix.map(({semanticJudgment,...r})=>r),additional:rows.filter(r=>r.id.startsWith("F")).map(({semanticJudgment,...r})=>r),ace:rows.filter(r=>["A","C","E"].includes(r.id)&&r.year===2027).map(r=>({id:r.id,status:r.status,ranking:r.ranking,claims:r.claims,allowed:r.allowed,groups:r.groups,connections:r.connections,codes:r.codes,context:r.semanticJudgment.natalInterpretation,bridges:r.semanticJudgment.judgmentConnections.map(c=>({from:c.edge.from,to:c.edge.to,effect:c.edge.effect})),temporalTags:[...new Set(r.semanticJudgment.annualInteraction.flatMap(t=>t.tags))]}))};
fs.writeFileSync(dir+"/final-criteria-review.json",JSON.stringify({summary,rows},null,2));
console.log("PHASE1B_FINAL_CRITERIA "+JSON.stringify(summary));
