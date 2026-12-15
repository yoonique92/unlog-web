import { evaluateCanonicalRelations } from "../../saju/canonicalRelationEvaluator";
import type { EvidenceMember, RelationEvidence, RelationObservation } from "../types";
export function collectRelations(members:readonly EvidenceMember[]):RelationEvidence[]{
 const visible=members.filter(m=>m.kind!=="hidden");
 const scopes:RelationObservation["scope"][]=["natal","natal_daeun","natal_annual","all"];
 const byId=new Map<string,RelationEvidence>();
 for(const scope of scopes){
   const selected=visible.filter(m=>m.scope==="natal"||scope==="all"||(scope==="natal_daeun"&&m.scope==="daeun")||(scope==="natal_annual"&&m.scope==="annual"));
   const result=evaluateCanonicalRelations({stems:selected.filter(m=>m.kind==="stem").map(m=>({key:m.id,symbol:m.symbol})),branches:selected.filter(m=>m.kind==="branch").map(m=>({key:m.id,symbol:m.symbol}))});
   for(const r of Object.values(result).flat()){
     const group=r.name==="삼합"||r.name==="방합";
     const memberIds=group?visible.filter(m=>m.kind==="branch"&&r.symbols.includes(m.symbol)).map(m=>m.id).sort():[...r.memberKeys].sort();
     const ambiguous=group&&memberIds.length>r.symbols.length;
     const signature=group?[...r.symbols].sort().join(""):memberIds.join("|");
     const id="relation:"+r.name+":"+r.elementType+":"+signature;
     const existing=byId.get(id);
     if(existing){existing.observations.push({scope,canonical:r});continue;}
     byId.set(id,{id,name:r.name,kind:r.kind,elementType:r.elementType,status:ambiguous?"ambiguous_membership":"known",candidateMemberIds:memberIds,confirmedMemberIds:ambiguous?[]:memberIds,originIds:memberIds.map(k=>visible.find(m=>m.id===k)!.originId).sort(),observations:[{scope,canonical:r}],pairOrGroupOriginId:"relation-origin:"+r.elementType+":"+signature,overlappingGroupIds:[]});
   }
 }
 const relations=[...byId.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 for(const r of relations)if(r.name==="반합")r.overlappingGroupIds=relations.filter(g=>g.name==="삼합"&&r.candidateMemberIds.every(id=>g.candidateMemberIds.includes(id))).map(g=>g.id);
 return relations;
}
