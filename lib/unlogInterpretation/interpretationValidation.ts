import type {EvidenceBundle} from "./types";
import {TRIAL_RULE_IDS,type InterpretationResult} from "./interpretationTypes";
import {EvidenceIndex,carrier,unique} from "./interpretationEvidence";
import {buildSemanticJudgment} from "./judgmentCriteria";
import {validateAnnualRoleExtension} from "./annualRoleExtension";
import {buildJudgmentHandoff} from "./judgmentHandoff";
// Validate link integrity, including the actual directional edge and
// annual role carriers. This checks software contracts, not prediction.
export function validateInterpretation(b:EvidenceBundle,r:InterpretationResult):string[]{
 const errors:string[]=[],x=new EvidenceIndex(b),check=(v:unknown,code:string)=>{if(!v)errors.push(code);};
 check(r.targetYear===b.targetYear,"target_year");
 check(r.appliedRuleIds.every(id=>TRIAL_RULE_IDS.includes(id)),"unapproved_rule");
 check(new Set(r.appliedRuleIds).size===r.appliedRuleIds.length,"duplicate_rule");
 check(r.usedFactIds.every(id=>x.facts.has(id)),"unknown_fact");
 check(r.judgmentFactIds.every(id=>r.usedFactIds.includes(id)),"judgment_provenance");
 check(r.observedFactIds.every(id=>x.facts.has(id)),"observed_provenance");
 check(r.usedOriginIds.every(id=>b.facts.some(f=>f.originIds.includes(id))),"unknown_origin");
 check(r.usedOriginIds.length===unique(r.usedOriginIds).length,"duplicate_origin");
 check(r.usedFactIds.length===unique(r.usedFactIds).length,"duplicate_fact");
 check(r.findings.length===new Set(r.findings.map(f=>f.id)).size,"duplicate_theme");
 if(!b.strength||!b.temporal.annual||b.invalidEvidence.length)check(!r.findings.length,"invalid_input_semantic_finding");
 for(const f of r.findings){
  check(r.appliedRuleIds.includes(f.ruleId),"unrecorded_rule");
  check(f.strengthLevel===b.strength?.level,"strength_changed");
  check(f.annualAnchorIds.length>0,"no_annual_anchor");
  check(f.interpretation.effect==="not_determined","effect_assertion");
  check(f.natalContextFactIds.every(id=>x.facts.has(id)),"natal_context_reference");
  check(f.supportingMatchIds.every(id=>[...b.rootMatches,...b.exposureMatches].some(m=>m.id===id)),"unknown_match");
  for(const p of [...f.paths,...f.counterPaths]){
   check(p.memberIds.every(id=>x.members.has(id)),"unknown_member");
   check(p.factIds.every(id=>x.facts.has(id)),"path_fact");
   check(p.edges.every(e=>!!x.edge(e.from,e.to,e.effect)),"path_edge");
   check(p.annualAnchorIds.every(id=>x.members.get(id)?.scope==="annual"),"annual_anchor");
   check(new Set(p.memberIds.map(id=>{const m=x.members.get(id);return m?carrier(m):id;})).size===p.memberIds.length,"duplicate_carrier");
  }
  check(f.paths.every(p=>p.annualAnchorIds.length>0),"unanchored_path");
  for(const a of [...f.interpretation.opportunities,...f.interpretation.burdens]){
   check(a.memberIds.length>0&&a.memberIds.every(id=>f.paths.some(p=>p.memberIds.includes(id))),"aspect_member");
   check(a.factIds.every(id=>f.supportingFactIds.includes(id)),"aspect_fact");
   check(a.pathKeys.every(k=>f.paths.some(p=>p.memberIds.join(">")===k)),"aspect_path");
  }
 }
 for(const c of r.coexistence){
  check(c.opportunityFactIds.length>0&&c.burdenFactIds.length>0,"coexistence_provenance");
  check(c.opportunityFactIds.every(id=>r.judgmentFactIds.includes(id))&&c.burdenFactIds.every(id=>r.judgmentFactIds.includes(id)),"coexistence_fact");
 }
 // Re-derive the lossless grouping and assert path coverage independently.
 const expectedHandoff=buildJudgmentHandoff(x,r.natal,r.temporal,r.findings,r.conflicts,r.primary);
 check(JSON.stringify(r.handoff)===JSON.stringify(expectedHandoff),"handoff_integrity");
 const refs=r.handoff.units.flatMap(u=>u.pathReferences.map(p=>p.findingId+"|"+p.pathKey));
 const expectedRefs=r.findings.flatMap(f=>f.paths.map(p=>f.id+"|"+p.memberIds.join(">")));
 check(JSON.stringify([...refs].sort())===JSON.stringify([...expectedRefs].sort()),"handoff_path_coverage");
 for(const u of r.handoff.units){
  check(u.annualAnchorIds.length>0,"handoff_annual_anchor");
  check(u.effect==="not_determined","handoff_effect");
  check(u.factIds.every(id=>r.judgmentFactIds.includes(id)),"handoff_fact");
  check(u.carrierIds.length===unique(u.carrierIds).length,"handoff_duplicate_carrier");
  check(u.annualCounterPaths.every(p=>p.annualAnchorIds.length>0)&&u.backgroundCounterPaths.every(p=>!p.annualAnchorIds.length),"handoff_counter_scope");
 }
 const semantic=buildSemanticJudgment(x,r.natal,r.temporal,r.findings,r.handoff);
 check(JSON.stringify(r.semanticJudgment)===JSON.stringify(semantic),"semantic_judgment_integrity");
 for(const c of r.semanticJudgment.claims){
  check(c.factIds.every(id=>x.facts.has(id)),"semantic_claim_fact");
  check(c.ruleIds.every(id=>r.appliedRuleIds.includes(id)),"semantic_claim_rule");
  check(c.memberIds.every(id=>x.members.has(id)),"semantic_claim_member");
  check(c.effect==="not_determined","semantic_effect");
  check(c.pathReferences.every(ref=>r.findings.some(f=>f.id===ref.findingId&&f.paths.some(p=>p.memberIds.join(">")===ref.pathKey&&p.annualAnchorIds.length))),"semantic_claim_path");
  if(c.criterion==="J01"){
   const scope=c.j01Evidence;
   check(!!scope&&scope.backgroundRef==="natalInterpretation","j01_scope");
   const paths=c.pathReferences.flatMap(ref=>r.findings.filter(f=>f.id===ref.findingId).flatMap(f=>f.paths.filter(p=>p.memberIds.join(">")===ref.pathKey)));
   const ids=unique(paths.flatMap(p=>p.memberIds)),facts=unique(paths.flatMap(p=>p.factIds));
   check(JSON.stringify(c.memberIds)===JSON.stringify(ids)&&JSON.stringify(c.factIds)===JSON.stringify(facts),"j01_direct_path_scope");
   if(scope){
    const matchIndex=new Map([...b.rootMatches,...b.exposureMatches].map(m=>[m.id,m]));
    const relatedCarriers=new Set(ids.filter(id=>id!=="natal.day.stem").map(id=>x.members.get(id)).filter(m=>!!m).map(carrier));
    check(scope.conditionMemberIds.every(id=>r.natal.members.some(m=>m.id===id))&&scope.conditionFactIds.every(id=>x.facts.has(id)),"j01_background_condition");
    check(scope.conditionMatchIds.every(id=>r.semanticJudgment.natalInterpretation.exactDayRootIds.includes(id)),"j01_condition_match");
    check(c.matchIds.every(id=>matchIndex.get(id)?.memberIds.some(mid=>{const m=x.members.get(mid);return mid!=="natal.day.stem"&&!!m&&relatedCarriers.has(carrier(m));})),"j01_direct_match");
    check(scope.relatedMatchFactIds.every(id=>x.facts.has(id)),"j01_match_fact");
    check(scope.counterPaths.every(p=>p.memberIds.some(id=>id!=="natal.day.stem"&&ids.includes(id))&&p.edges.every(e=>!!x.edge(e.from,e.to,e.effect))&&p.factIds.every(id=>x.facts.has(id))),"j01_counter_scope");
    check(scope.backgroundRelationGroupIds.every(id=>!c.relationGroupIds.includes(id)&&r.temporal.relationGroups.some(g=>g.id===id)),"j01_background_relation");
   }
  }else check(!c.j01Evidence,"j01_scope_on_other_criterion");
 }
 check(r.semanticJudgment.allowedClaims.every(id=>r.semanticJudgment.claims.some(c=>c.id===id&&c.status==="conditional")),"semantic_allowed_claim");
 if(r.semanticJudgment.coreJudgment.status==="limited"||r.semanticJudgment.coreJudgment.status==="blocked")check(r.semanticJudgment.allowedClaims.length===0,"semantic_limit");
 for(const c of r.semanticJudgment.judgmentConnections)check(c.path.annualAnchorIds.length>0&&!!x.edge(c.edge.from,c.edge.to,c.edge.effect)&&c.effect==="not_determined","semantic_bridge");
 check(r.primary.findingIds.every(id=>r.findings.some(f=>f.id===id)),"unknown_primary");
 if(r.primary.status==="no_supported_finding")check(!r.primary.findingIds.length,"fallback");
 if(r.primary.status==="selected")check(r.primary.findingIds.length===1,"forced_primary");
 for(const g of r.temporal.relationGroups){
  check(g.relationIds.every(id=>b.relations.some(z=>z.id===id)),"relation_reference");
  check(g.effect==="not_determined","relation_effect");
  if(g.membershipStatus==="ambiguous")check(g.confirmedMemberIds.length===0,"ambiguous_member_promotion");
 }
 if(b.natal.birthTimeUnknown)check(r.usedFactIds.every(id=>!id.startsWith("natal.hour.")),"unknown_hour_leak");
 return unique([...errors,...validateAnnualRoleExtension(b,r)]);
}

