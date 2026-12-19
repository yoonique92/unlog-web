import type {EvidenceBundle,EvidenceMember} from "./types";
import type {EvidencePath,InterpretationResult,JudgmentUnit,Role} from "./interpretationTypes";
import type {ClaimCode,ClaimReference} from "./judgmentCriteriaTypes";
import {EvidenceIndex,carrier,roleOf,unique} from "./interpretationEvidence";

export const ANNUAL_ROLE_EXTENSION_VERSION="UNLOG_ANNUAL_ROLE_EXTENSION_V1" as const;
export type AnnualRoleOptions={p1s?:boolean;p1f?:boolean;p2?:boolean};
type Flags=Required<AnnualRoleOptions>;
type Kind="P1-S"|"P1-F"|"P2";
const D="natal.day.stem";
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const pathKey=(p:EvidencePath)=>p.memberIds.join(">");
const pathIdentity=(p:EvidencePath)=>JSON.stringify([p.memberIds,p.edges]);
const dedup=(ps:EvidencePath[])=>[...new Map(ps.map(p=>[pathIdentity(p),p])).values()].sort((a,b)=>pathIdentity(a).localeCompare(pathIdentity(b)));
export interface SurfaceObservation {
 annualMemberId:string; subtype:string; family:Role;
 subtypeBackground:{natalSurfaceIds:string[];daeunSurfaceIds:string[];natalHiddenIds:string[];status:"natal_surface_present"|"daeun_surface_only"|"hidden_known_to_annual_surface"|"absent_in_known_background_surface"};
 familyBackground:SurfaceObservation["subtypeBackground"];
 factIds:string[];originIds:string[];
 temporalHidden:"not_available"; effect:"not_determined";
}
export interface AnnualRoleCandidate {
 id:string;kind:Kind;status:"conditional";effect:"not_determined";groupId:string;unitIds:string[];
 memberIds:string[];factIds:string[];originIds:string[];scopes:EvidencePath["scopes"];
 originalReferences:ClaimReference[];originalClaimIds:string[];rulebookReferences:string[];
 directPaths:EvidencePath[];counterPaths:EvidencePath[];
 surface?:SurfaceObservation;
 annualTags:InterpretationResult["semanticJudgment"]["annualInteraction"][number]["tags"];
 natalContext:InterpretationResult["semanticJudgment"]["natalInterpretation"];
 limitations:string[];reason:string;
 permitted:"surface_role_participation"|"result_requirement_link"|"activity_requirement_control_candidate";
 prohibited:readonly string[];
 publication:{free:"conditional_function_and_material_counter";detail:"exact_paths_and_background_reference_only"};
}
export interface AnnualRoleExtension {
 version:typeof ANNUAL_ROLE_EXTENSION_VERSION;flags:Flags;targetYear:number;calculationBaseCommit:string;
 surfaceObservations:SurfaceObservation[];absence:{family:Role;reason:"no_annual_surface_participation";familyBackground:SurfaceObservation["familyBackground"]}[];
 candidates:AnnualRoleCandidate[];
 decisions:{kind:Kind;status:"applied"|"held"|"not_applicable"|"disabled";reason:string}[];
 ranking:"not_established_by_extension";effect:"not_determined";
}
const flagsOf=(o:AnnualRoleOptions):Flags=>({p1s:o.p1s===true,p1f:o.p1f===true,p2:o.p2===true});
const prohibited=["actual_effect","ranking","event_prediction","new_causality","first_lifetime_role","heavenly_stem_exposure","actual_responsibility_increase","successful_seven_killing_control","burden_reduction"] as const;

export function buildAnnualRoleExtension(b:EvidenceBundle,r:InterpretationResult,o:AnnualRoleOptions):AnnualRoleExtension|undefined{
 const flags=flagsOf(o);if(!Object.values(flags).some(Boolean))return undefined;
 const x=new EvidenceIndex(b),s=r.semanticJudgment;
 const e:AnnualRoleExtension={version:ANNUAL_ROLE_EXTENSION_VERSION,flags,targetYear:b.targetYear,calculationBaseCommit:b.calculationBaseCommit,surfaceObservations:[],absence:[],candidates:[],decisions:[],ranking:"not_established_by_extension",effect:"not_determined"};
 const enabled:Record<Kind,boolean>={"P1-S":flags.p1s,"P1-F":flags.p1f,P2:flags.p2};
 const kinds:Kind[]=["P1-S","P1-F","P2"];
 const roles:Role[]=["wealth","officer","resource","output","peer"];
 const expectedVisible=["natal.year.stem","natal.year.branch","natal.month.stem","natal.month.branch",D,"natal.day.branch","natal.hour.stem","natal.hour.branch","daeun.stem","daeun.branch","annual.stem","annual.branch"];
 const invalid=b.schemaVersion!==r.evidenceSchemaVersion||b.calculationBaseCommit!==r.calculationBaseCommit||b.rulebookVersion!==r.rulebookVersion||b.targetYear!==r.targetYear||
  !b.temporal.annual||!b.temporal.targetDaeun||b.natal.birthTimeUnknown||!b.strength||b.invalidEvidence.length>0||b.missingEvidence.length>0||
  x.members.size!==b.members.length||new Set(b.facts.map(f=>f.id)).size!==b.facts.length||x.edges.size!==b.elementEdges.length||
  !expectedVisible.every(id=>{const m=x.members.get(id);return !!m&&m.scope===id.split(".")[0]&&m.kind===id.split(".").at(-1)&&x.known(m)})||
  b.members.some(m=>!x.known(m))||s.coreJudgment.status==="blocked"||s.coreJudgment.status==="limited"||r.handoff.readiness==="blocked"||r.handoff.readiness==="limited"||
  ["very_weak","very_strong"].includes(b.strength?.level??"");
 if(invalid){e.decisions=kinds.map(kind=>({kind,status:enabled[kind]?"held":"disabled",reason:enabled[kind]?"restricted_or_incomplete_source":"flag_off"}));return e;}
 const visible=b.members.filter(m=>m.kind!=="hidden"&&roleOf(m)&&x.known(m)).sort((a,b)=>a.id.localeCompare(b.id));
 const uncertain=(ids:string[])=>b.ambiguousEvidence.some(z=>ids.some(id=>z.field===id||z.field.startsWith(id+".")));
 const factIds=(ids:string[])=>unique(ids.flatMap(id=>{const m=x.members.get(id);return m?x.factIds(m):[]}));
 const originIds=(ids:string[])=>unique(ids.flatMap(id=>x.facts.get(id)?.originIds??[]));
 const bg=(pred:(m:EvidenceMember)=>boolean):SurfaceObservation["subtypeBackground"]=>{
  const natalSurfaceIds=visible.filter(m=>m.scope==="natal"&&pred(m)).map(m=>m.id),daeunSurfaceIds=visible.filter(m=>m.scope==="daeun"&&pred(m)).map(m=>m.id);
  const natalHiddenIds=unique(b.members.filter(m=>m.scope==="natal"&&m.kind==="hidden"&&x.known(m)&&pred(m)).map(m=>m.id));
  return {natalSurfaceIds,daeunSurfaceIds,natalHiddenIds,status:natalSurfaceIds.length?"natal_surface_present":daeunSurfaceIds.length?"daeun_surface_only":natalHiddenIds.length?"hidden_known_to_annual_surface":"absent_in_known_background_surface"};
 };
 // Absence refers to the complete known surface, not a lifetime or temporal hidden stem.
 const observe=(m:EvidenceMember):SurfaceObservation=>{
  const subtypeBackground=bg(z=>z.tenGod===m.tenGod),familyBackground=bg(z=>roleOf(z)===roleOf(m));
  // Include the known comparison population, not only positive matches.
  const facts=factIds(b.members.filter(z=>z.scope==="natal"||z.scope==="daeun"||z.id===m.id).map(z=>z.id));
  return {annualMemberId:m.id,subtype:m.tenGod!,family:roleOf(m)!,subtypeBackground,familyBackground,factIds:facts,originIds:originIds(facts),temporalHidden:"not_available",effect:"not_determined"};
 };
 const observations=visible.filter(m=>m.scope==="annual").map(observe);
 if(flags.p1s){e.surfaceObservations=observations;e.absence=roles.filter(role=>!observations.some(m=>m.family===role)).map(family=>({family,reason:"no_annual_surface_participation",familyBackground:bg(z=>roleOf(z)===family)}));}
 const groupFor=(id:string)=>s.coreJudgment.groups.find(g=>g.unitIds.includes(id));
 const eligible=(rule:"R16"|"R17",code:ClaimCode)=>{
  const f=r.findings.find(f=>f.id===rule&&f.status==="candidate");
  if(!f)return [];
  return r.handoff.units.filter(u=>u.status==="candidate"&&r.handoff.eligibleUnitIds.includes(u.id)&&groupFor(u.id)).flatMap(u=>u.pathReferences.filter(ref=>ref.findingId===rule).flatMap(ref=>{
   const p=f.paths.find(p=>pathKey(p)===ref.pathKey);
   if(!p||p.memberIds.length!==3||uncertain(p.memberIds)||!same(x.path(p.memberIds,p.edges),p))return [];
   const claims=s.claims.filter(c=>c.unitId===u.id&&c.code===code&&c.status==="conditional"&&s.allowedClaims.includes(c.id)&&c.pathReferences.some(q=>same(q,ref)));
   return claims.length?[{u,p,ref,claims}]:[];
  }));
 };
 const rolePaths=eligible("R16","external_requirements").filter(({p})=>{
  const [g,i,d]=p.memberIds.map(id=>x.members.get(id)!);
  return d.id===D&&g.scope==="annual"&&g.kind!=="hidden"&&i.kind!=="hidden"&&roleOf(g)==="officer"&&roleOf(i)==="resource"&&same(p,x.path([g.id,i.id,D],[{from:g.id,to:i.id,effect:"drain"},{from:i.id,to:D,effect:"drain"}]));
 });
 const activityPaths=eligible("R17","activity_to_resource_path").filter(({p})=>{
  const [d,o,w]=p.memberIds.map(id=>x.members.get(id)!);
  return d.id===D&&o.scope!=="annual"&&w.scope==="annual"&&o.kind!=="hidden"&&w.kind!=="hidden"&&roleOf(o)==="output"&&roleOf(w)==="wealth"&&same(p,x.path([D,o.id,w.id],[{from:D,to:o.id,effect:"drain"},{from:o.id,to:w.id,effect:"drain"}]));
 });
 type Source=typeof activityPaths[number];
 const direct=(ids:string[],effects:EvidencePath["edges"][number]["effect"][])=>x.path(ids,effects.map((effect,i)=>({from:ids[i],to:ids[i+1],effect})));
 const relatedCounters=(ids:string[],sources:Source[])=>{
  const existing=sources.flatMap(a=>[...a.u.annualCounterPaths,...a.u.backgroundCounterPaths,...r.findings.filter(f=>f.id===a.ref.findingId).flatMap(f=>f.counterPaths)]).filter(p=>p.memberIds.some(id=>id!==D&&ids.includes(id))&&same(x.path(p.memberIds,p.edges),p));
  const added:EvidencePath[]=[];
  for(const a of visible)for(const t of [D,...ids]){
   if(a.id===t||(!ids.includes(a.id)&&!ids.includes(t)))continue;
   const dest=x.members.get(t);
   const sourceRole=roleOf(a),targetRole=dest&&roleOf(dest);
   if(!dest||!((ids.includes(a.id)&&t===D&&sourceRole==="officer")||
      (ids.includes(t)&&((sourceRole==="resource"&&targetRole==="output")||(sourceRole==="wealth"&&targetRole==="resource")||(sourceRole==="output"&&targetRole==="officer")||(sourceRole==="peer"&&targetRole==="wealth")||(sourceRole==="officer"&&targetRole==="peer")))))continue;
   const p=direct([a.id,t],["wealth"]);if(p)added.push(p);
  }
  return dedup([...existing,...added]);
 };
 const candidate=(kind:Kind,sources:Source[],paths:EvidencePath[],counters:EvidencePath[],reason:string,surface?:SurfaceObservation)=>{
  const group=groupFor(sources[0].u.id)!;
  const refs=[...new Map(sources.map(a=>[JSON.stringify(a.ref),a.ref])).values()];
  const memberIds=unique(paths.flatMap(p=>p.memberIds));
  const facts=unique([...paths.flatMap(p=>p.factIds),...(surface?.factIds??[])]);
  const tags=unique(s.annualInteraction.filter(a=>sources.some(z=>a.unitId===z.u.id&&a.ruleId===z.ref.findingId&&a.pathKey===z.ref.pathKey)).flatMap(a=>a.tags)) as AnnualRoleCandidate["annualTags"];
  const id=kind+"|"+b.targetYear+"|"+JSON.stringify(paths.map(pathIdentity).sort());
  const item:AnnualRoleCandidate={id,kind,status:"conditional",effect:"not_determined",groupId:group.id,unitIds:unique(sources.map(a=>a.u.id)),memberIds,factIds:facts,originIds:originIds(facts),scopes:[...new Set(paths.flatMap(p=>p.scopes))].sort(),originalReferences:refs,originalClaimIds:unique(sources.flatMap(a=>a.claims.map(c=>c.id))),rulebookReferences:kind==="P1-S"?["R06","R07","R08","R11","R12","R13","R16","J03"]:kind==="P1-F"?["R06","R16","R17","R20","R22","J01","J02","J03","J04"]:["R06","R17","R20","R22","J01","J02","R26_direction_only","R27_direction_only"],
   directPaths:dedup(paths),counterPaths:dedup(counters),...(surface?{surface}:{}),annualTags:tags,natalContext:structuredClone(s.natalInterpretation),limitations:unique([...sources.flatMap(a=>a.u.limitations),...s.limitations,"structural_function_only_effect_unresolved"]),reason,
   permitted:kind==="P1-S"?"surface_role_participation":kind==="P1-F"?"result_requirement_link":"activity_requirement_control_candidate",prohibited,publication:{free:"conditional_function_and_material_counter",detail:"exact_paths_and_background_reference_only"}};
  if(!e.candidates.some(c=>c.id===id))e.candidates.push(item);
 };
 let heldP1=false,heldP2=false;
 for(const a of rolePaths){
  const g=a.p.memberIds[0],obs=observations.find(m=>m.annualMemberId===g)!;
  if(flags.p1s&&obs&&["hidden_known_to_annual_surface","absent_in_known_background_surface"].includes(obs.subtypeBackground.status)){
   candidate("P1-S",[a],[a.p],relatedCounters(a.p.memberIds,[a]),"new_annual_surface_subtype_not_exposure_or_event",obs);
  }
 }
 for(const a of activityPaths){
  const [,o,w]=a.p.memberIds;
  if(flags.p1f)for(const v of rolePaths){
   const [g]=v.p.memberIds,group=groupFor(a.u.id);
   const bridge=direct([o,w,g],["drain","drain"]);
   if(!bridge)continue;
   if(!group||group.kind!=="composite"||!group.unitIds.includes(v.u.id)||!s.judgmentConnections.some(c=>group.connectionIds.includes(c.id)&&c.unitIds.includes(a.u.id)&&c.unitIds.includes(v.u.id)&&same(x.path(c.path.memberIds,c.path.edges),c.path))){heldP1=true;continue;}
   candidate("P1-F",[a,v],[a.p,v.p,bridge],relatedCounters([o,w,g,...v.p.memberIds],[a,v]),"same_eligible_group_exact_annual_wealth_officer_chain",observations.find(m=>m.annualMemberId===g));
  }
  if(flags.p2&&x.members.get(o)?.tenGod==="식신"){
   const creation=s.claims.find(c=>c.unitId===a.u.id&&c.code==="creation_completion_activity"&&s.allowedClaims.includes(c.id)&&c.pathReferences.some(ref=>same(ref,a.ref)));
   if(!creation)continue;
   for(const k of visible.filter(m=>m.scope!=="annual"&&m.tenGod==="편관")){
    const kId=k.id,control=direct([o,kId],["wealth"]),alternative=direct([o,w,kId],["drain","drain"]);
    if(!control||!alternative||uncertain([o,w,kId])){heldP2=true;continue;}
    const group=groupFor(a.u.id)!;
    if(r.handoff.units.some(u=>r.handoff.eligibleUnitIds.includes(u.id)&&u.memberIds.includes(kId)&&!group.unitIds.includes(u.id))){heldP2=true;continue;}
    const resourceControls=visible.filter(m=>roleOf(m)==="resource").flatMap(m=>{const p=direct([m.id,o],["wealth"]);return p?[p]:[]});
    const toResource=visible.filter(m=>roleOf(m)==="resource").flatMap(m=>{const p=direct([w,m.id],["wealth"]);return p?[p]:[]});
    candidate("P2",[{...a,claims:[...a.claims,creation]}],[a.p,control,alternative],dedup([alternative,...resourceControls,...toResource,...relatedCounters([o,w,kId],[a])]),"same_food_god_annual_wealth_and_nonannual_seven_killing_with_opposing_direction");
   }
  }
 }
 e.candidates.sort((a,b)=>a.id.localeCompare(b.id));
 e.decisions=kinds.map(kind=>({kind,status:!enabled[kind]?"disabled":e.candidates.some(c=>c.kind===kind)?"applied":kind==="P1-F"&&heldP1||kind==="P2"&&heldP2?"held":"not_applicable",reason:!enabled[kind]?"flag_off":e.candidates.some(c=>c.kind===kind)?"exact_structural_candidate_only":kind==="P1-F"&&heldP1?"independent_or_unproven_group":kind==="P2"&&heldP2?"missing_exact_path_or_independent_group":"no_eligible_annual_role_function"}));
 return e;
}
export function validateAnnualRoleExtension(b:EvidenceBundle,r:InterpretationResult):string[]{
 if(!r.annualRoleExtension)return [];
 const e=r.annualRoleExtension;
 return same(e,buildAnnualRoleExtension(b,r,e.flags))?[]:["annual_role_extension_integrity"];
}
