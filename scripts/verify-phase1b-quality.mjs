import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results/quality",read=p=>JSON.parse(fs.readFileSync(dir+"/"+p+".json","utf8"));
const before=read("before"),after=read("after");
assert.equal(before.length,34);assert.equal(after.length,34);
const counts=(rows,key)=>Object.fromEntries([...new Set(rows.map(key))].sort().map(s=>[s,rows.filter(r=>key(r)===s).length]));
const core=r=>r.findings.map(({limitingReasons,...f})=>f);
const rows=[];
for(let i=0;i<before.length;i++){
 const a=before[i],b=after[i],x=a.result,y=b.result;
 assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);assert.deepEqual(a.bundle,b.bundle);
 assert.deepEqual(core(x),core(y)); // no new or removed rule paths/aspects/context
 for(const k of ["appliedRuleIds","exclusions","natal","temporal","observedFactIds","judgmentFactIds","usedFactIds","usedOriginIds"])assert.deepEqual(x[k],y[k]);
 const oldUnresolved=x.conflicts.filter(c=>c.status==="unresolved");
 const audit=oldUnresolved.map(c=>{
  const n=y.conflicts.find(d=>JSON.stringify(d.findingIds)===JSON.stringify(c.findingIds));
  assert.ok(n);assert.equal(n.kind,"structural_tension");assert.equal(n.status,"coexisting");
  assert.ok(n.structuralCounterPaths.length);
  const [f,g]=c.findingIds.map(id=>x.findings.find(f=>f.id===id));
  const hasCompatibleAspects=x.coexistence.some(k=>c.findingIds.includes(k.opportunityFindingId)&&c.findingIds.includes(k.burdenFindingId));
  return {findingIds:c.findingIds,oldReason:c.reason,classification:["structural_direction_only","no_approved_effect_resolution",...(hasCompatibleAspects?["compatible_opportunity_burden_descriptions"]:[]),...(c.sharedCarrierIds.length?["shared_carrier"]:[]),...(n.structuralCounterPaths.some(p=>!p.annualAnchorIds.length)?["background_direction_included"]:[])],counterPaths:n.structuralCounterPaths,sharedCarrierIds:c.sharedCarrierIds,sharedResourceUnits:y.handoff.units.filter(u=>u.findingIds.includes(f.id)&&u.findingIds.includes(g.id)).map(u=>u.id),effectResolution:"not_determined"};
 });
 const u=y.handoff.units;
 const refs=u.flatMap(u=>u.pathReferences.map(p=>p.findingId+"|"+p.pathKey));
 assert.deepEqual(refs.sort(),y.findings.flatMap(f=>f.paths.map(p=>f.id+"|"+p.memberIds.join(">"))).sort());
 for(const g of u){assert.ok(g.annualAnchorIds.length);assert.equal(g.effect,"not_determined");assert.equal(new Set(g.carrierIds).size,g.carrierIds.length);}
 if(x.primary.status==="limited"||x.primary.status==="no_supported_finding")assert.equal(y.primary.status,x.primary.status);
 rows.push({id:a.id,targetYear:a.targetYear,before:x.primary,after:y.primary,oldUnresolvedPairs:audit,ruleIds:y.appliedRuleIds,findings:y.findings.map(f=>({id:f.id,paths:f.paths,opportunities:f.interpretation.opportunities,burdens:f.interpretation.burdens,limitations:f.limitingReasons})),readiness:y.handoff.readiness,ranking:y.handoff.ranking,context:y.handoff.context,units:u,unresolved:y.unresolved,limitations:y.limitations});
}
const matrix=rows.filter(r=>!r.id.startsWith("F"));
assert.equal(matrix.length,30);
assert.deepEqual(counts(matrix,r=>r.before.status),{co_primary:2,limited:6,selected:3,unresolved:19});
const pending=matrix.filter(r=>r.before.status==="unresolved");
assert.equal(pending.length,19);assert.ok(pending.every(r=>r.oldUnresolvedPairs.length>0));
const categories=[...new Set(pending.flatMap(r=>r.oldUnresolvedPairs.flatMap(p=>p.classification)))].sort();
const summary={before:counts(matrix,r=>r.before.status),after:counts(matrix,r=>r.after.status),readiness:counts(matrix,r=>r.readiness),oldUnresolvedCases:pending.length,oldUnresolvedPairs:pending.reduce((n,r)=>n+r.oldUnresolvedPairs.length,0),classificationCaseCounts:Object.fromEntries(categories.map(k=>[k,pending.filter(r=>r.oldUnresolvedPairs.some(p=>p.classification.includes(k))).length])),sharedResourceCases:pending.filter(r=>r.oldUnresolvedPairs.some(p=>p.sharedResourceUnits.length)).length,semanticContradictionProvenCases:0,unchangedRulePaths:34,rows:matrix.map(r=>({id:r.id,year:r.targetYear,before:r.before.status,after:r.after.status,readiness:r.readiness,units:r.units.length,oldUnresolvedPairs:r.oldUnresolvedPairs.length})),ace:rows.filter(r=>["A","C","E"].includes(r.id)&&r.targetYear===2027).map(r=>({id:r.id,context:r.context,readiness:r.readiness,units:r.units.map(u=>({family:u.family,focus:u.focusMemberId,anchors:u.annualAnchorIds,rules:u.findingIds,members:u.members.map(m=>[m.id,m.symbol,m.tenGod]),facets:u.facets.map(f=>f.code),annualCounters:u.annualCounterPaths.length,backgroundCounters:u.backgroundCounterPaths.length}))}))};
fs.writeFileSync(dir+"/review.json",JSON.stringify({summary,rows},null,2));
console.log("PHASE1B_QUALITY "+JSON.stringify(summary));
