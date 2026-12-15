import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results",read=p=>JSON.parse(fs.readFileSync(dir+"/"+p,"utf8"));
const before=read("before-snapshot.json"),after=read("after-snapshot.json"),beforeBundles=read("before/evidence-bundles.json"),afterBundles=read("after/evidence-bundles.json");
assert.deepEqual(after,before);assert.deepEqual(afterBundles,beforeBundles);
assert.deepEqual(read("before/canonical-observations.json"),read("after/canonical-observations.json"));
assert.equal(before.rows.length,210);assert.equal(before.calculations.length,34);assert.equal(Object.keys(afterBundles).length,21);
for(const row of before.rows)assert.equal(row.copies.length,19);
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


const report={baseline:"7fd725beedb9122e1c22a9bcc1da462f221ab474",total:3990,unchanged:3990,changed:0,overallDirectUnchanged:34,canonicalObservations:9,identicalBundles:21,structuralChecks};
fs.writeFileSync(dir+"/phase1b-regression.json",JSON.stringify(report,null,2));console.log("PHASE1B_REGRESSION "+JSON.stringify(report));
