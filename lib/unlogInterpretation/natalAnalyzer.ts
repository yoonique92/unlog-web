import {EvidenceIndex,unique} from "./interpretationEvidence";
import type {NatalAnalysis} from "./interpretationTypes";
export function analyzeNatal(x:EvidenceIndex):NatalAnalysis{
 const b=x.bundle,members=b.members.filter(m=>m.scope==="natal"&&x.known(m)).map(m=>x.describe(m));
 const ids=new Set(members.map(m=>m.id)),matches=b.rootMatches.filter(r=>r.memberIds.every(id=>ids.has(id))),exposures=b.exposureMatches.filter(r=>r.memberIds.every(id=>ids.has(id)));
 const factIds=unique([...members.flatMap(m=>m.factIds),...["natal.month.season","natal.strength"].filter(id=>x.facts.has(id))]);
 return {ruleId:"R09",status:b.natal.dayMaster&&b.natal.season&&b.strength&&!b.invalidEvidence.length&&!b.missingEvidence.some(e=>e.field.startsWith("pillars.")||e.field.startsWith("hiddenStems.")||e.field.startsWith("natal."))&&!b.natal.birthTimeUnknown?"known":"limited",dayMaster:b.natal.dayMaster,season:b.natal.season,strength:b.strength,visibleElements:b.natal.visibleElements,birthTimeUnknown:b.natal.birthTimeUnknown,members,exactRootIds:matches.filter(r=>r.kind==="same_stem_root").map(r=>r.id).sort(),sameElementSupportIds:matches.filter(r=>r.kind==="same_element_support").map(r=>r.id).sort(),exposureIds:exposures.map(r=>r.id).sort(),supportingMemberIds:members.filter(m=>m.dayEffect==="same"||m.dayEffect==="resource").map(m=>m.id),drainingMemberIds:members.filter(m=>m.dayEffect==="drain").map(m=>m.id),wealthMemberIds:members.filter(m=>m.dayEffect==="wealth").map(m=>m.id),controllingMemberIds:members.filter(m=>m.dayEffect==="control").map(m=>m.id),factIds};
}
