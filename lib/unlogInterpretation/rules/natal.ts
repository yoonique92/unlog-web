import type { EvidenceEdge, EvidenceMatch, EvidenceMember } from "../types";
import { getElementEffect } from "../../myeongri/elements";
export function buildElementEdges(members:readonly EvidenceMember[]):EvidenceEdge[]{
 return members.flatMap(from=>members.filter(to=>to.id!==from.id).map(to=>({from:from.id,to:to.id,effect:getElementEffect(from.element,to.element),originIds:[from.originId,to.originId].sort()})));
}
export function buildRootAndExposureMatches(members:readonly EvidenceMember[]){
 const visible=members.filter(m=>m.scope==="natal"&&m.kind==="stem");
 const hidden=members.filter(m=>m.scope==="natal"&&m.kind==="hidden");
 const rootMatches:EvidenceMatch[]=[],exposureMatches:EvidenceMatch[]=[];
 for(const v of visible)for(const h of hidden){
   if(v.element!==h.element)continue;
   const memberIds:[string,string]=[v.id,h.id],originIds=[v.originId,h.originId].sort();
   const kind=v.symbol===h.symbol?"same_stem_root":"same_element_support";
   rootMatches.push({id:kind+":"+memberIds.join("|"),kind,memberIds,originIds});
   if(v.symbol===h.symbol)exposureMatches.push({id:"exposure:"+memberIds.join("|"),kind:"exact_stem_exposure",memberIds,originIds});
 }
 return {rootMatches,exposureMatches};
}
