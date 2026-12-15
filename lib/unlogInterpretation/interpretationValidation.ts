import type {EvidenceBundle} from "./types";
import {TRIAL_RULE_IDS,type InterpretationResult} from "./interpretationTypes";
import {EvidenceIndex,carrier,unique} from "./interpretationEvidence";
// Validate link integrity, including the actual directional edge and
// annual role carriers. This checks software contracts, not prediction.
export function validateInterpretation(b:EvidenceBundle,r:InterpretationResult):string[]{
 const errors:string[]=[],x=new EvidenceIndex(b),check=(v:unknown,code:string)=>{if(!v)errors.push(code);};
 check(r.targetYear===b.targetYear,"target_year");
 check(r.appliedRuleIds.every(id=>TRIAL_RULE_IDS.includes(id)),"unapproved_rule");
 check(new Set(r.appliedRuleIds).size===r.appliedRuleIds.length,"duplicate_rule");
 check(r.usedFactIds.every(id=>x.facts.has(id)),"unknown_fact");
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
 }
 check(r.primary.findingIds.every(id=>r.findings.some(f=>f.id===id)),"unknown_primary");
 if(r.primary.status==="no_supported_finding")check(!r.primary.findingIds.length,"fallback");
 if(r.primary.status==="selected")check(r.primary.findingIds.length===1,"forced_primary");
 for(const g of r.temporal.relationGroups){
  check(g.relationIds.every(id=>b.relations.some(z=>z.id===id)),"relation_reference");
  check(g.effect==="not_determined","relation_effect");
  if(g.status==="unresolved")check(g.confirmedMemberIds.length===0,"ambiguous_member_promotion");
 }
 if(b.natal.birthTimeUnknown)check(r.usedFactIds.every(id=>!id.startsWith("natal.hour.")),"unknown_hour_leak");
 return unique(errors);
}
