import {makeAnnualRoleDelivery,validateAnnualRoleDelivery,type AnnualRoleDelivery} from "./annualRolePreview";
import type { ClaimCode } from "./judgmentCriteriaTypes";
import type { NarrativePlan, MeaningBinding } from "./narrativePlanTypes";
import type { CopyTrace } from "./copyResultTypes";

export const PREVIEW_SCOPE_VERSION = "UNLOG_FREE_PREVIEW_SCOPE_V1" as const;
export type PreviewDisposition = "direct" | "compressed" | "deferred" | "missing";
export interface PreviewMeaningDelivery {
  meaningId: string;
  code: ClaimCode;
  groupId: string;
  unitId: string;
  expressionId: string;
  claimIds: string[];
  directPathIds: string[];
  disposition: PreviewDisposition;
  reason: "direct_sentence" | "shared_sentence_scopes_retained" | "long_term_path_explanation_only" | "missing_required_meaning";
  sentenceIndices: number[];
  // Deferred explanation is not deleted and cannot acquire a new interpretation.
  deferredSource?: MeaningBinding;
}
export interface FreePreviewScope {
  annualRoleExtension?:AnnualRoleDelivery;
  version: typeof PREVIEW_SCOPE_VERSION;
  state: NarrativePlan["state"];
  ranking: NarrativePlan["source"]["ranking"];
  // Neither selection nor publication ordering modifies semantic rank.
  selectionAuthority: "approved_publication_scope_only";
  deliveries: PreviewMeaningDelivery[];
  groups: NarrativePlan["groups"];
  connections: NarrativePlan["connections"];
  originLedger: NarrativePlan["originLedger"];
  connectionDeliveries: { connectionId: string; pathId: string; unitIds: [string,string]; sentenceIndicesByUnit: [number[],number[]]; meaningRelationship: "connected_coexisting_not_causal" }[];
  originDeliveries: { originId: string; ownerExpressionId: string; sentenceIndices: number[]; disposition: "sentence_reference" | "retained_for_detail" | "missing" }[];
  limitations: string[];
  unresolved: string[];
  preserved: { requiredMeaning: boolean; independentGroups: boolean; connectedGroups: boolean; opportunityBurden: boolean; limitations: boolean };
}
const uniq = <T>(xs: readonly T[]) => [...new Set(xs)];
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && uniq(a).length === a.length && a.every(x=>b.includes(x));

// Only the explanation of an already scoped long-term mediation path may be
// deferred. All J01 conditions, J02 facets, both transition tags and counters
// remain mandatory, even when repeated across independent groups.
export function mayDefer(m: MeaningBinding, plan: NarrativePlan): boolean {
  return m.code === "daeun_mediated" && m.role === "long_term_mediation" &&
    m.perspectives.length === 0 && m.qualifies.length > 0 &&
    m.qualifies.every(q=>plan.meanings.some(x=>x.id===q.meaningId &&
      x.groupId===m.groupId && x.unitId===m.unitId && x.role==="annual_subject" &&
      q.sharedPathIds.length>0 && q.sharedPathIds.every(id=>x.directPathIds.includes(id)))) &&
    m.provenance.every(ref=>ref.annualInteractions.some(a=>a.tags.includes("daeun_mediated")));
}
const deliveryTrace = (t: CopyTrace) => t.role==="annual_flow" || t.role==="qualification";

export function makePreviewScope(plan: NarrativePlan, traces: CopyTrace[]): FreePreviewScope {
  const deliveries = plan.meanings.map((m): PreviewMeaningDelivery=>{
    const sentenceIndices = traces.flatMap((t,i)=>deliveryTrace(t)&&(t.deliveryMeaningIds??t.meaningIds).includes(m.id)?[i]:[]);
    const deferred = !sentenceIndices.length && mayDefer(m,plan);
    const compressed = sentenceIndices.some(i=>(traces[i].deliveryMeaningIds??traces[i].meaningIds).length>1);
    return {meaningId:m.id,code:m.code,groupId:m.groupId,unitId:m.unitId,
      expressionId:plan.expressions.find(e=>e.bindingIds.includes(m.id))?.id??"",
      claimIds:[...m.claimIds],directPathIds:[...m.directPathIds],
      disposition:sentenceIndices.length?(compressed?"compressed":"direct"):deferred?"deferred":"missing",
      reason:sentenceIndices.length?(compressed?"shared_sentence_scopes_retained":"direct_sentence"):deferred?"long_term_path_explanation_only":"missing_required_meaning",
      sentenceIndices,...(deferred?{deferredSource:structuredClone(m)}:{})};
  });
  const represented = new Set(deliveries.filter(d=>d.sentenceIndices.length>0).map(d=>d.meaningId));
  const connectionDeliveries:FreePreviewScope["connectionDeliveries"]=plan.connections.flatMap(c=>c.bindings.map(b=>{
    const indices=(unitId:string)=>uniq(deliveries.filter(d=>d.unitId===unitId&&plan.meanings.some(m=>m.id===d.meaningId&&m.role==="annual_subject")).flatMap(d=>d.sentenceIndices));
    return {connectionId:b.connectionId,pathId:b.pathId,unitIds:[...b.unitIds] as [string,string],
      sentenceIndicesByUnit:[indices(b.unitIds[0]),indices(b.unitIds[1])] as [number[],number[]],
      meaningRelationship:"connected_coexisting_not_causal" as const};
  }));
  const originDeliveries:FreePreviewScope["originDeliveries"]=plan.originLedger.map(o=>{
    const owners=deliveries.filter(d=>d.expressionId===o.mentionOwnerExpressionId),sentenceIndices=uniq(owners.flatMap(d=>d.sentenceIndices));
    return {originId:o.originId,ownerExpressionId:o.mentionOwnerExpressionId,sentenceIndices,
      disposition:sentenceIndices.length?"sentence_reference":owners.length&&owners.every(d=>d.disposition==="deferred")?"retained_for_detail":"missing"};
  });
  const requiredMeaning=originDeliveries.every(o=>o.disposition!=="missing")&&deliveries.every(d=>d.disposition!=="missing" &&
    (d.disposition==="deferred"||d.sentenceIndices.length===1));
  const independentGroups=plan.groups.every(g=>g.units.every(u=>u.subjectMeaningIds.every(id=>represented.has(id))));
  const connectedGroups=connectionDeliveries.every(d=>d.sentenceIndicesByUnit.every(indices=>indices.length>0))&&plan.connections.every(c=>c.bindings.every(b=>
    plan.groups.some(g=>g.connectionIds.includes(b.connectionId)&&b.unitIds.every(id=>
      g.units.some(u=>u.unitId===id&&u.subjectMeaningIds.every(m=>represented.has(m)))))));
  const opportunityBurden=plan.groups.every(g=>g.units.every(u=>
    [...u.perspectives.opportunityMeaningIds,...u.perspectives.burdenMeaningIds].every(id=>represented.has(id)) &&
    u.perspectives.samePathPairs.every(pair=>traces.some(t=>deliveryTrace(t)&&
      (t.deliveryMeaningIds??t.meaningIds).includes(pair.opportunityMeaningId)&&(t.deliveryMeaningIds??t.meaningIds).includes(pair.burdenMeaningId)))));
  const limitations=plan.meanings.filter(m=>m.role==="opposing_direction"||m.role==="natal_condition"||m.role==="annual_transition").every(m=>represented.has(m.id));
  const extension=makeAnnualRoleDelivery(plan,traces);
  return {...(extension?{annualRoleExtension:extension}:{}),version:PREVIEW_SCOPE_VERSION,state:plan.state,ranking:plan.source.ranking,selectionAuthority:"approved_publication_scope_only",
    deliveries,groups:structuredClone(plan.groups),connections:structuredClone(plan.connections),
    originLedger:structuredClone(plan.originLedger),connectionDeliveries,originDeliveries,limitations:[...plan.limitations],unresolved:[...plan.unresolved],
    preserved:{requiredMeaning,independentGroups,connectedGroups,opportunityBurden,limitations}};
}

/** Independent structural check. Does not assert that Korean prose is semantically
 * perfect; each authored clause must also be inspected in the qualitative review. */
export function validatePreviewScope(plan: NarrativePlan, traces: CopyTrace[], scope: FreePreviewScope): string[] {
  const errors:string[]=[];
  const req=(ok:unknown,code:string)=>{if(!ok)errors.push(code);};
  const expected=makePreviewScope(plan,traces);
  req(JSON.stringify(scope)===JSON.stringify(expected),"preview_source_scope");
  req(same(scope.deliveries.map(d=>d.meaningId),plan.meanings.map(m=>m.id)),"preview_all_meanings");
  req(same(uniq(scope.deliveries.flatMap(d=>d.claimIds)),plan.allowedClaimIds),"preview_all_claims");
  for(const [key,value] of Object.entries(expected.preserved))req(value,"preview_"+key);
  for(const t of traces){
    const ms=plan.meanings.filter(m=>t.meaningIds.includes(m.id));
    req(same(t.meaningIds,ms.map(m=>m.id)),"preview_sentence_meanings");
    req((t.deliveryMeaningIds??[]).every(id=>t.meaningIds.includes(id)),"preview_delivery_references");
    req(same(t.claimIds,uniq(ms.flatMap(m=>m.claimIds))),"preview_sentence_claims");
    req(same(t.directPathIds,uniq(ms.flatMap(m=>m.directPathIds))),"preview_sentence_paths");
    req(same(t.directFactIds,uniq(ms.flatMap(m=>m.provenance.flatMap(ref=>ref.originalClaimFactIds)))),"preview_sentence_direct_facts");
    req(t.scenes.every(s=>plan.scenes.some(candidate=>JSON.stringify(candidate)===JSON.stringify(s))),"preview_scene_permission");
    req(uniq(t.deliveryMeaningIds??[]).length===(t.deliveryMeaningIds??[]).length,"preview_delivery_duplicate");
    req(same(t.groupIds,uniq(ms.map(m=>m.groupId)))&&same(t.unitIds,uniq(ms.map(m=>m.unitId))),"preview_sentence_groups");
    req(t.directConnectionIds.every(id=>plan.connections.some(c=>c.bindings.some(b=>b.connectionId===id&&b.unitIds.every(u=>t.unitIds.includes(u))))),"preview_sentence_connection");
  }
  return uniq([...errors,...validateAnnualRoleDelivery(plan,traces,scope.annualRoleExtension)]);
}

