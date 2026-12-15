import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(dir+"/"+p,"utf8"));
const before=read("before-snapshot.json"),after=read("after-snapshot.json");
const beforeBundles=read("before/evidence-bundles.json"),afterBundles=read("after/evidence-bundles.json");
assert.deepEqual(read("before/canonical-observations.json"),read("after/canonical-observations.json"));
assert.deepEqual(afterBundles,beforeBundles);
assert.equal(Object.keys(afterBundles).length,21);
const oldSentence="서로 다른 경험을 해보되 시간과 책임을 감당할 수 있는 범위는 분명히 두는 것이 좋습니다.";
const newSentence="서로 다른 경험을 해보되 시간과 책임을 감당할 수 있는 범위는 분명히 두는 편이 좋아요.";
assert.equal(before.rows.length,210);assert.equal(after.rows.length,210);
const changes=[],overallChanges=[];
for(let i=0;i<before.rows.length;i++){
 const {copies:a,...ak}=before.rows[i],{copies:b,...bk}=after.rows[i];assert.deepEqual(ak,bk);
 assert.equal(a.length,19);assert.equal(b.length,19);
 for(let j=0;j<19;j++)if(JSON.stringify(a[j])!==JSON.stringify(b[j]))changes.push({...ak,index:j,before:a[j],after:b[j]});
}
assert.equal(before.calculations.length,34);assert.equal(after.calculations.length,34);
for(let i=0;i<before.calculations.length;i++){
 const {overall:a,...x}=before.calculations[i],{overall:b,...y}=after.calculations[i];
 assert.deepEqual(x,y);
 assert.deepEqual(b,{...a,body:a.body.replace(oldSentence,newSentence)});
 if(JSON.stringify(a)!==JSON.stringify(b))overallChanges.push({id:x.id,targetYear:x.targetYear,before:a,after:b});
}
// Independent structural direction/identity check of the emitted bundles.
const generate={wood:"fire",fire:"earth",earth:"metal",metal:"water",water:"wood"},control={wood:"earth",earth:"water",water:"fire",fire:"metal",metal:"wood"};
const effect=(a,b)=>a===b?"same":generate[b]===a?"resource":generate[a]===b?"drain":control[b]===a?"control":"wealth";
let structuralChecks=0;
function check(value){assert.ok(value);structuralChecks++;}
for(const b of Object.values(afterBundles)){
 const members=new Map(b.members.map(m=>[m.id,m]));check(members.size===b.members.length);
 check(new Set(b.facts.map(f=>f.id)).size===b.facts.length);
 check(new Set(b.relations.map(r=>r.id)).size===b.relations.length);
 check(b.activeSemanticRuleIds.length===0);
 const counts={wood:0,fire:0,earth:0,metal:0,water:0};
 for(const m of b.members)if(m.scope==="natal"&&m.kind!=="hidden")counts[m.element]++;
 assert.deepEqual(counts,b.natal.visibleElements);structuralChecks++;
 for(const f of b.facts){for(const id of f.memberIds)check(members.has(id));check(new Set(f.sourceSignalIds).size===f.sourceSignalIds.length);}
 for(const e of b.elementEdges){check(members.has(e.from)&&members.has(e.to)&&e.from!==e.to);check(effect(members.get(e.from).element,members.get(e.to).element)===e.effect);}
 for(const r of b.relations){for(const id of r.candidateMemberIds)check(members.has(id));if(r.status==="ambiguous_membership")check(r.confirmedMemberIds.length===0);for(const o of r.observations)for(let i=0;i<o.canonical.memberKeys.length;i++)check(members.get(o.canonical.memberKeys[i])?.symbol===o.canonical.symbols[i]);}
 for(const r of [...b.rootMatches,...b.exposureMatches]){const [a,c]=r.memberIds.map(id=>members.get(id));check(!!a&&!!c&&a.element===c.element);check(r.kind==="same_element_support"?a.symbol!==c.symbol:a.symbol===c.symbol);}
 for(const a of b.sourceSignalAliases)if(a.status==="linked")check(b.facts.some(f=>f.id===a.factId&&f.value===a.value&&f.sourceSignalIds.includes(a.signalId)));
 if(b.natal.birthTimeUnknown)check(!b.members.some(m=>m.position==="hour"));
}

const report={baseline:"6719ffbf6d7e5a96dc7559b44342733bba0d5ec5",total:3990,unchanged:3990-changes.length,changed:changes.length,unexpected:changes.length,identicalBundles:21,normalCalculationComparisons:34,structuralChecks,overallChanges,changes};
fs.writeFileSync(dir+"/final-comparison.json",JSON.stringify(report,null,2));console.log("FINAL_COMPARISON "+JSON.stringify({...report,changes:undefined,overallChanges:overallChanges.length}));assert.equal(changes.length,0);
