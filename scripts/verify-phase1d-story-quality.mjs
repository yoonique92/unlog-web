import fs from "node:fs";
import assert from "node:assert/strict";
const root="stabilization-results";
const read=p=>JSON.parse(fs.readFileSync(root+"/"+p+".json","utf8"));
const old=read("story-baseline/copy-results"),current=read("copy/copy-results");
const oldMatrix=read("story-baseline/context-copies"),matrix=read("copy/context-copies");
assert.equal(old.length,34);assert.equal(current.length,34);
const sorted=a=>[...a].sort();
const summary={baseline:"6308f8b7441b8920d951738419f28543d031b7af",cases:[],contextBefore:oldMatrix.statuses,contextAfter:matrix.statuses};
for(let i=0;i<current.length;i++){
  const a=old[i],b=current[i];
  assert.equal(a.id,b.id);assert.equal(a.targetYear,b.targetYear);
  for(const kind of ["copy","contextual"]){
    const x=a[kind],y=b[kind];
    assert.equal(x.status,y.status, b.id+" "+b.targetYear+" "+kind);
    for(const k of ["source","allowedClaimIds","prohibitedClaims","limitations","unresolved","omissions","excluded","unexpressedMeaningIds"])assert.deepEqual(x[k],y[k]);
    for(const k of ["version","groups","connections","originLedger","limitations","unresolved","ranking","preserved"])assert.deepEqual(x.previewScope[k],y.previewScope[k]);
    // Compression layout may change; the requirement to publish or defer an ID cannot.
    const policy=r=>r.previewScope.deliveries.map(({disposition,sentenceIndices,reason,...d})=>({...d,deferred:disposition==="deferred"}));
    assert.deepEqual(policy(x),policy(y));
    for(const t of y.traces){
      const clauses=t.previewClauses??[];
      assert.deepEqual(sorted(clauses.flatMap(c=>c.meaningIds)),sorted(t.deliveryMeaningIds??[]));
      for(const c of clauses)assert(t.text.includes(c.text));
    }
  }
  summary.cases.push({id:b.id,targetYear:b.targetYear,before:a.copy,after:b.copy,beforeContext:a.contextual,afterContext:b.contextual});
}
assert.equal(oldMatrix.checked,1470);assert.equal(matrix.checked,1470);
assert.equal(matrix.examples.length,147);
summary.context=matrix.examples.map((b,i)=>{const a=oldMatrix.examples[i];for(const k of ["id","targetYear","love","career","title"])if(k!=="title")assert.equal(a[k],b[k]);return {before:a,after:b};});
fs.writeFileSync(root+"/copy/story-quality-comparison.json",JSON.stringify(summary,null,2));
console.log("Exact second-edition source scope/deferral comparison: 34 cases; context matrix:",matrix.statuses);
