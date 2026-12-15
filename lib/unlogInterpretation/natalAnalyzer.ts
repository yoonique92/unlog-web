import {EvidenceIndex,unique} from "./interpretationEvidence";
import type {NatalAnalysis,NatalCompoundPath} from "./interpretationTypes";
export function analyzeNatal(x:EvidenceIndex):NatalAnalysis{
 const b=x.bundle,members=b.members.filter(m=>m.scope==="natal"&&x.known(m)).map(m=>x.describe(m));
 const ids=new Set(members.map(m=>m.id)),matches=b.rootMatches.filter(r=>r.memberIds.every(id=>ids.has(id))),exposures=b.exposureMatches.filter(r=>r.memberIds.every(id=>ids.has(id)));
 const compoundPaths:NatalCompoundPath[]=[];
 const surface=(r:Parameters<EvidenceIndex["of"]>[0])=>x.of(r).filter(m=>m.scope==="natal");
 const D="natal.day.stem";
 for(const o of surface("output"))for(const w of surface("wealth")){
  const p=x.path([D,o.id,w.id],[{from:D,to:o.id,effect:"drain"},{from:o.id,to:w.id,effect:"drain"}]);if(p)compoundPaths.push({kind:"output_to_wealth",path:p});
 }
 for(const o of surface("officer"))for(const r of surface("resource")){
  const p=x.path([o.id,r.id,D],[{from:o.id,to:r.id,effect:"drain"},{from:r.id,to:D,effect:"drain"}]);if(p)compoundPaths.push({kind:"officer_to_resource",path:p});
 }
 for(const r of surface("resource"))for(const peer of surface("peer")){
  const p=x.path([r.id,D,peer.id],[{from:r.id,to:D,effect:"drain"},{from:D,to:peer.id,effect:"same"}]);if(p)compoundPaths.push({kind:"resource_and_peer",path:p});
 }
 const factIds=unique([...members.flatMap(m=>m.factIds),...["natal.month.season","natal.strength"].filter(id=>x.facts.has(id))]);
 return {ruleId:"R09",status:b.natal.dayMaster&&b.natal.season&&b.strength&&!b.invalidEvidence.length&&!b.missingEvidence.some(e=>e.field.startsWith("pillars.")||e.field.startsWith("hiddenStems.")||e.field.startsWith("natal."))&&!b.natal.birthTimeUnknown?"known":"limited",dayMaster:b.natal.dayMaster,season:b.natal.season,strength:b.strength,visibleElements:b.natal.visibleElements,birthTimeUnknown:b.natal.birthTimeUnknown,members,exactRootIds:matches.filter(r=>r.kind==="same_stem_root").map(r=>r.id).sort(),sameElementSupportIds:matches.filter(r=>r.kind==="same_element_support").map(r=>r.id).sort(),exposureIds:exposures.map(r=>r.id).sort(),supportingMemberIds:members.filter(m=>m.dayEffect==="same"||m.dayEffect==="resource").map(m=>m.id),drainingMemberIds:members.filter(m=>m.dayEffect==="drain").map(m=>m.id),wealthMemberIds:members.filter(m=>m.dayEffect==="wealth").map(m=>m.id),controllingMemberIds:members.filter(m=>m.dayEffect==="control").map(m=>m.id),factIds,compoundPaths};
}
