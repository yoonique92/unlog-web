import {EvidenceIndex,unique} from "./interpretationEvidence";
import type {TemporalAnalysis,RelationGroup,EvidencePath} from "./interpretationTypes";
export function analyzeTemporal(x:EvidenceIndex):TemporalAnalysis{
 const b=x.bundle,groups=new Map<string,typeof b.relations>();
 for(const r of b.relations){const group=groups.get(r.pairOrGroupOriginId)??[];group.push(r);groups.set(r.pairOrGroupOriginId,group);}
 const relationGroups:RelationGroup[]=[...groups].map(([id,rs])=>{
  const ambiguous=rs.some(r=>r.status==="ambiguous_membership");
  const unresolved=ambiguous||new Set(rs.map(r=>r.kind)).size>1;
  return {id,relationIds:unique(rs.map(r=>r.id)),names:unique(rs.map(r=>r.name)),status:unresolved?"unresolved":"observed",membershipStatus:ambiguous?"ambiguous":"confirmed",candidateMemberIds:unique(rs.flatMap(r=>r.candidateMemberIds)),confirmedMemberIds:ambiguous?[]:unique(rs.flatMap(r=>r.confirmedMemberIds)),observations:rs.flatMap(r=>r.observations),overlapGroupIds:unique(rs.flatMap(r=>r.overlappingGroupIds)),effect:"not_determined"};
 });
 // Keep cross-scope relations in their canonical direction, only one orientation
 // per unordered pair (the inverse is not independent evidence).
 const connections:EvidencePath[]=[];
 for(const a of b.members.filter(m=>m.kind!=="hidden"))for(const c of b.members.filter(m=>m.kind!=="hidden"&&m.scope!==a.scope&&m.id>a.id)){
  const edge=x.edge(a.id,c.id);if(!edge)continue;
  const p=x.path([a.id,c.id],[{from:a.id,to:c.id,effect:edge.effect}]);if(p)connections.push(p);
 }
 return {targetYear:b.targetYear,annual:b.temporal.annual,daeun:b.temporal.targetDaeun,members:b.members.filter(m=>m.scope!=="natal"&&x.known(m)).map(m=>x.describe(m)),connections,relationGroups};
}
