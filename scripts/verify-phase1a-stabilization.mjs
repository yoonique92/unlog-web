import fs from "node:fs";
import assert from "node:assert/strict";
const dir="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(dir+"/"+p,"utf8"));
const before=read("before-snapshot.json"),after=read("after-snapshot.json");
const beforeBundles=read("before/evidence-bundles.json"),afterBundles=read("after/evidence-bundles.json");
assert.deepEqual(read("before/canonical-observations.json"),read("after/canonical-observations.json"));
const malformed=["S03","S04","S09","S10","S11","S12"];
let identicalBundles=0;for(const id of Object.keys(beforeBundles)){
 if(malformed.includes(id)){assert.equal(afterBundles[id].strength,null);assert.ok(afterBundles[id].invalidEvidence.some(e=>e.code==="noncanonical_hidden_stem"));}
 else{assert.deepEqual(afterBundles[id],beforeBundles[id],id);identicalBundles++;}
}
assert.equal(identicalBundles,15);
const condOld="즐거운 일이라도 이동과 준비가 겹치면 집중력이 떨어지는 시점이 예상보다 빨리 찾아와요. 새 활동을 들인 만큼 회복 시간을 함께 확보해야 넓어진 생활 반경을 오래 유지할 수 있습니다.";
const condNew="즐거운 일이라도 이동과 준비가 겹치면 예상보다 빨리 집중력이 떨어져, 평소 하던 식사나 집안일을 뒤로 미루는 날이 늘어날 수 있어요.";
const careerOld="특히 잘해온 업무 때문에 기존 책임은 줄지 않은 채 새로운 몫만 더해질 수 있다는 점을 살펴야 합니다. 협업 제안이 들어오면 내가 결정할 수 있는 범위와 다른 사람에게 요청할 수 있는 지원이 무엇인지 확인할 필요가 있어요.";
const careerNew="특히 잘해온 업무 때문에 기존 책임은 줄지 않은 채 새로운 몫만 더해질 수 있는데, 협업 제안을 받을 때 결정할 수 있는 범위와 다른 사람에게 요청할 수 있는 지원을 함께 살피면 맡은 일의 실질적인 부담이 드러나요.";
const oldTitle="지금의 기반 위에 펼쳐보는 다음 가능성",newTitle="해오던 일을 지키며 새 기회를 직접 시험해 보는 해";
assert.equal(before.rows.length,210);assert.equal(after.rows.length,210);
const changes=[],unexpected=[],overallChanges=[];
for(let i=0;i<before.rows.length;i++){
 const {copies:a,...ak}=before.rows[i],{copies:b,...bk}=after.rows[i];assert.deepEqual(ak,bk);
 assert.equal(a.length,19);assert.equal(b.length,19);
 for(let j=0;j<19;j++){
  if(JSON.stringify(a[j])===JSON.stringify(b[j]))continue;
  const old=a[j],next=b[j],expected={...old};
  if(j===3&&old.body.includes(careerOld)&&old.body.startsWith("올해는 익숙한 활동 방식과 새롭게 맡을 일이 맞지 않는 부분을 발견할 수 있습니다."))expected.body=old.body.replace(careerOld,careerNew);
  if(j===4&&old.body.includes(condOld))expected.body=old.body.replace(condOld,condNew);
  const allowed=JSON.stringify(expected)===JSON.stringify(next);
  const item={...ak,index:j,before:old,after:next,allowed};changes.push(item);if(!allowed)unexpected.push(item);
 }
}
assert.equal(before.calculations.length,34);assert.equal(after.calculations.length,34);
for(let i=0;i<before.calculations.length;i++){
 const {overall:a,...x}=before.calculations[i],{overall:b,...y}=after.calculations[i];
 assert.deepEqual(x,y); // entire normal bundle, Canonical, Facts, Signals, Formula A, D
 if(JSON.stringify(a)!==JSON.stringify(b)){
  const expected={...a,headline:a.headline===oldTitle?newTitle:a.headline};
  assert.deepEqual(b,expected);overallChanges.push({id:x.id,targetYear:x.targetYear,before:a,after:b});
 }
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
const report={total:3990,unchanged:3990-changes.length,changed:changes.length,unexpected:unexpected.length,identicalBundles,normalCalculationComparisons:34,structuralChecks,malformedFixtures:malformed,overallChanges,changes};
fs.writeFileSync(dir+"/comparison.json",JSON.stringify(report,null,2));console.log("STABILIZATION_COMPARISON "+JSON.stringify({...report,changes:undefined,overallChanges:overallChanges.length}));assert.equal(unexpected.length,0);
