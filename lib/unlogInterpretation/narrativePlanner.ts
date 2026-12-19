import {validateAnnualRoleExtension} from "./annualRoleExtension";
import {makeAnnualRolePreview} from "./annualRolePreview";
import { UNLOG_READING_POLICY } from "../fortuneCopy/readingPolicy";
import type { EvidenceBundle } from "./types";
import type { InterpretationResult, EvidencePath } from "./interpretationTypes";
import type { ClaimCode, ClaimReference, QualifiedClaim } from "./judgmentCriteriaTypes";
import type { NarrativePlan, NarrativeContext, MeaningBinding, MeaningRole, ExpressionTask, PathTrace, UnitStory, SceneAxis, ScenePermission } from "./narrativePlanTypes";

// Read-only presentation classification of existing approved claim codes.
// No new fortune meaning, scoring, date, ranking, or event inference.
const roles: Record<ClaimCode, MeaningRole> = {
  resource_commitment_and_capacity: "annual_subject",
  support_path_for_external_requirements: "annual_subject",
  external_requirements: "annual_subject",
  activity_to_resource_path: "annual_subject",
  output_consumption: "annual_subject",
  shared_resource_allocation: "annual_subject",
  support_and_peer_basis: "annual_subject",
  established_knowledge_support: "specific_perspective",
  selective_knowledge_support: "specific_perspective",
  similar_role_independent_share: "specific_perspective",
  shared_resource_allocation_perspective: "specific_perspective",
  creation_completion_activity: "specific_perspective",
  expression_improvement_activity: "specific_perspective",
  rooted_support_with_activity_resource_path: "natal_condition",
  support_and_drain_control_context: "natal_condition",
  support_under_control_or_drain_context: "natal_condition",
  support_with_control_direction: "natal_condition",
  existing_structure_reconnected: "annual_transition",
  annual_connection_added: "annual_transition",
  daeun_mediated: "long_term_mediation",
  annual_counter_direction: "opposing_direction",
};
const uniq = (xs: readonly string[]) => [...new Set(xs)].sort();
const pathKey = (p: EvidencePath) => p.memberIds.join(">");
const refKey = (r: ClaimReference) => JSON.stringify([r.findingId,r.pathKey]);
const overlap = (a: readonly string[], b: readonly string[]) => a.filter(x => b.includes(x));
const key = (p: EvidencePath) => JSON.stringify([[...p.memberIds].sort(), p.edges.map(e => JSON.stringify([e.from,e.to,e.effect])).sort()]);
const clone = <T>(x: T): T => structuredClone(x);
function invariant(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error("Invalid narrative source: " + detail);
}
const free = UNLOG_READING_POLICY.content.free_yearly;
const policy: NarrativePlan["policy"] = {
  readingVersion: UNLOG_READING_POLICY.version, voiceAuthority: UNLOG_READING_POLICY.voiceAuthority, voiceContentKind: "yearly_section",
  headlineCharacters: free.headline, bodyCharacters: free.body, paragraphs: free.paragraphs, scope: free.scope,
  interpretationPercent: 90, advicePercent: 10, advice: "optional_only_directly_grounded_no_specific_response_plan",
  finalSentence: "restate_existing_meaning_no_new_topic", expressionOrderIsPriority: false, uncertainty: "conditional_not_prediction",
};

// Examples of permitted scene categories, not copy or extra astrology. A
// context may narrow the scene for an existing subject; it cannot create it.
const axes: Partial<Record<ClaimCode,{axis:SceneAxis;genericScene:string}>> = {
  external_requirements: {axis:"requirements",genericScene:"existing_responsibilities_and_requirements"},
  support_path_for_external_requirements: {axis:"learning_and_support",genericScene:"knowledge_or_support_for_requirements"},
  activity_to_resource_path: {axis:"activity_and_output",genericScene:"activity_results_and_resources"},
  output_consumption: {axis:"time_and_effort",genericScene:"effort_and_time_for_activity"},
  resource_commitment_and_capacity: {axis:"resource_commitment",genericScene:"available_resources_and_commitments"},
  shared_resource_allocation: {axis:"shared_allocation",genericScene:"allocation_of_shared_resources"},
  support_and_peer_basis: {axis:"independent_activity_with_support",genericScene:"support_and_own_activity"},
};
const careerScenes: Record<NonNullable<NarrativeContext["career"]>,string> = {
  student:"study_and_assignments", job_seeking:"preparation_and_learning", employed:"current_work_and_responsibilities",
  career_transition:"current_work_and_preparation", freelance_self_employed:"projects_and_existing_work",
  homemaker:"household_tasks_and_resources", retired:"daily_activities_and_existing_commitments",
};
const loveScenes: Partial<Record<NonNullable<NarrativeContext["love"]>,string>> = {
  dating:"shared_plans_or_resources", engaged:"existing_joint_preparations_or_resources", married:"shared_household_resources_or_plans",
};
function scenesFor(bindings: MeaningBinding[], context: NarrativeContext): ScenePermission[] {
  return bindings.flatMap(b => {
    const a=axes[b.code]; if (b.role!=="annual_subject" || !a) return [];
    const p: ScenePermission={meaningId:b.id,...a,mode:"illustrative_only_not_event"};
    // Shared allocation can be illustrated in an existing relationship;
    // no relationship formation, marriage, breakup, or income event is authorized.
    if (a.axis==="shared_allocation" && context.love && loveScenes[context.love])
      p.context={dimension:"love",key:context.love,scene:loveScenes[context.love]!};
    else if(context.career && careerScenes[context.career])
      p.context={dimension:"career",key:context.career,scene:careerScenes[context.career]};
    return [p];
  });
}

/** Isolated Phase 1C. Only the semantic contract assigns meaning and priority.
 * The old handoff is used for path/facet provenance, never for selecting a theme.
 * This function returns a plan; it does not produce a user-facing string. */
export function planNarrative(result: InterpretationResult, bundle: EvidenceBundle, context: NarrativeContext = {}, publication: {annualRolePreview?:boolean} = {}): NarrativePlan {
  const s=result.semanticJudgment;
  invariant(s?.version==="UNLOG_SEMANTIC_JUDGMENT_V1" && result.schemaVersion==="UNLOG_INTERPRETATION_V1","contract version");
  invariant(bundle.schemaVersion===result.evidenceSchemaVersion && bundle.targetYear===result.targetYear && bundle.calculationBaseCommit===result.calculationBaseCommit && bundle.rulebookVersion===result.rulebookVersion,"evidence bundle identity");
  const evidenceFacts=new Map(bundle.facts.map(f=>[f.id,f]));
  const evidenceMembers=new Set(bundle.members.map(m=>m.id));
  const evidenceEdges=new Set(bundle.elementEdges.map(e=>JSON.stringify([e.from,e.to,e.effect])));
  const knownFacts=(ids:readonly string[])=>uniq(ids.filter(id=>evidenceFacts.get(id)?.status==="known"));
  const source: NarrativePlan["source"] = {
    interpretationVersion:result.schemaVersion,semanticVersion:s.version,year:result.targetYear,
    calculationBaseCommit:result.calculationBaseCommit,rulebookVersion:result.rulebookVersion,
    status:s.coreJudgment.status,reason:s.coreJudgment.reason,ranking:s.ranking,
  };
  const base: NarrativePlan={
    version:"UNLOG_NARRATIVE_PLAN_V1",contentKind:"free_yearly",source,state:s.coreJudgment.status,
    policy:clone(policy),natalBackground:clone(s.natalInterpretation),groups:[],meanings:[],expressions:[],pathLedger:[],connections:[],originLedger:[],
    titleIntent:null,body:null,scenes:[],allowedClaimIds:uniq(s.allowedClaims),prohibitedClaims:clone(s.prohibitedClaims),
    limitations:uniq([...result.limitations,...s.limitations,...s.claims.flatMap(c=>c.limitations)]),
    unresolved:uniq(result.unresolved),excluded:[],omissions:[],
  };
  if(publication.annualRolePreview){
    invariant(!!result.annualRoleExtension && !validateAnnualRoleExtension(bundle,result).length,"annual role extension source");
    base.annualRolePreview=makeAnnualRolePreview(result.annualRoleExtension!);
  }
  const allowed=new Set(s.allowedClaims);
  invariant(allowed.size===s.allowedClaims.length,"duplicate allowed claim");
  const restricted=s.coreJudgment.status==="limited"||s.coreJudgment.status==="blocked";
  if (restricted || !allowed.size) {
    // V1 never authorizes claims for limited or blocked sources. Fail closed if inconsistent.
    invariant(!restricted||!allowed.size,"restricted source authorized claims");
    base.state=restricted?s.coreJudgment.status:"blocked";
    base.excluded=s.claims.map(c=>({claimId:c.id,reason:"source_restricted"}));
    return base;
  }
  const claims=new Map(s.claims.map(c=>[c.id,c]));
  invariant(claims.size===s.claims.length,"duplicate claim ID");
  for(const id of allowed) invariant(claims.has(id)&&claims.get(id)!.status==="conditional","unresolved allowed claim "+id);
  const units=new Map(result.handoff.units.map(u=>[u.id,u]));
  const connections=new Map(s.judgmentConnections.map(c=>[c.id,c]));
  const foundPaths=new Map(result.findings.flatMap(f=>f.paths.map(p=>[refKey({findingId:f.id,pathKey:pathKey(p)}),p] as const)));
  const ledger=new Map<string,PathTrace>();
  function register(p:EvidencePath,scope:PathTrace["scopes"][number],ref?:ClaimReference): string {
    invariant(p.memberIds.every(id=>evidenceMembers.has(id))&&p.factIds.every(id=>evidenceFacts.get(id)?.status==="known")
      &&p.edges.every(e=>evidenceEdges.has(JSON.stringify([e.from,e.to,e.effect]))),"path not supported by evidence bundle");
    invariant(scope!=="background_analogue"||!p.annualAnchorIds.length,"annual path presented as nonannual background");
    const id=key(p);
    const row:PathTrace=ledger.get(id)??{id,path:clone(p),findingReferences:[],scopes:[]};
    // Preserve distinct upstream references, while storing one actual directed path.
    if(ref&&!row.findingReferences.some(r=>refKey(r)===refKey(ref)))row.findingReferences.push(clone(ref));
    if(!row.scopes.includes(scope))row.scopes.push(scope);
    ledger.set(id,row);return id;
  }
  function direct(ref:ClaimReference):string{
    const p=foundPaths.get(refKey(ref));invariant(p&&p.annualAnchorIds.length,"missing actual annual finding path");
    return register(p,"direct_annual",ref);
  }
  const covered=new Set<string>(), seenUnits=new Set<string>(), seenConnections=new Set<string>();
  const groupRows=[...s.coreJudgment.groups].sort((a,b)=>a.id.localeCompare(b.id));
  for(const group of groupRows){
    invariant(group.unitIds.length>0 && (group.kind==="composite") === (group.unitIds.length>1),"group kind");
    const story: NarrativePlan["groups"][number]={groupId:group.id,kind:group.kind,units:[],connectionIds:uniq(group.connectionIds),mode:group.kind==="composite"?"direct_edges_only":"standalone",reason:group.reason};
    for(const unitId of uniq(group.unitIds)){
      const u=units.get(unitId);invariant(u&&!seenUnits.has(unitId),"unknown or repeated semantic unit");
      seenUnits.add(unitId);
      const selected=group.claimIds.filter(id=>allowed.has(id)&&claims.get(id)?.unitId===unitId).map(id=>claims.get(id)!);
      invariant(selected.length,"empty authorized unit");
      const byMeaning=new Map<string,QualifiedClaim[]>();
      for(const c of selected){
        invariant(!covered.has(c.id),"repeated allowed claim group");
        covered.add(c.id);
        invariant(c.effect==="not_determined" && roles[c.code] && c.pathReferences.length,"claim must have authorized role and trace");
        invariant(c.pathReferences.every(r=>u.pathReferences.some(ur=>refKey(ur)===refKey(r))),"claim path outside unit");
        const id=JSON.stringify([group.id,unitId,c.criterion,c.code]);
        byMeaning.set(id,[...(byMeaning.get(id)??[]),c]);
      }
      const bindings:MeaningBinding[]=[];
      for(const [id,cs] of [...byMeaning].sort(([a],[b])=>a.localeCompare(b))){
        const c=cs[0];
        const provenance:MeaningBinding["provenance"]=cs.map(cl=>{
          const ids=uniq(cl.pathReferences.map(direct));
          invariant(cl.criterion!=="J01"||cl.j01Evidence,"J01 evidence scope missing");
          const interactions=s.annualInteraction.filter(t=>t.unitId===unitId&&cl.pathReferences.some(r=>r.findingId===t.ruleId&&r.pathKey===t.pathKey));
          invariant(interactions.length>0,"missing annual interaction");
          const annualInteractions=interactions.map(t=>({
            pathId:direct({findingId:t.ruleId,pathKey:t.pathKey}),ruleId:t.ruleId,pathKey:t.pathKey,tags:clone(t.tags),
            backgroundPathIds:uniq(t.backgroundAnalogues.map(p=>register(p,"background_analogue"))),counterPathIds:uniq(t.counterPaths.map(p=>register(p,"counter_direction"))),
          }));
          cl.j01Evidence?.counterPaths.forEach(p=>register(p,"counter_direction"));
          return {claimId:cl.id,source:cl.source,directPathIds:ids,originalClaimMemberIds:clone(cl.memberIds),
            originalClaimFactIds:clone(cl.factIds),originalClaimOriginIds:clone(cl.originIds),matchIds:clone(cl.matchIds),
            relationGroupIds:clone(cl.relationGroupIds),...(cl.j01Evidence?{j01Evidence:clone(cl.j01Evidence)}:{}),
            annualInteractions,limitations:clone(cl.limitations)};
        });
        // Existing facet polarity is trace detail only. Never assign polarity to a
        // subtype, background condition, or temporal tag by its label.
        const perspectives:MeaningBinding["perspectives"]=roles[c.code]==="annual_subject"?u.facets.filter(f=>f.code===c.code).flatMap(f=>{
          const refs=cs.flatMap(cl=>cl.pathReferences).filter(r=>r.findingId===f.ruleId&&f.pathKeys.includes(r.pathKey));
          return refs.length?[{kind:f.kind,ruleId:f.ruleId,pathIds:uniq(refs.map(direct))}]:[];
        }):[];
        const b:MeaningBinding={id,groupId:group.id,unitId,criterion:c.criterion,code:c.code,role:roles[c.code],
          claimIds:uniq(cs.map(cl=>cl.id)),directPathIds:uniq(provenance.flatMap(p=>p.directPathIds)),provenance,perspectives,
          qualifies:[],effect:"not_determined",limitations:uniq(cs.flatMap(cl=>cl.limitations))};
        bindings.push(b);
        if(cs.length>1)base.omissions.push({bindingId:id,claimIds:b.claimIds,reason:"repeat_meaning_within_unit_full_provenance_retained"});
      }
      const subjects=bindings.filter(b=>b.role==="annual_subject");
      invariant(subjects.length,"authorized unit lacks annual subject");
      for(const b of bindings.filter(b=>b.role!=="annual_subject")) b.qualifies=subjects.flatMap(a=>{
        const sharedPathIds=overlap(b.directPathIds,a.directPathIds);
        return sharedPathIds.length?[{meaningId:a.id,sharedPathIds}]:[];
      });
      const opp=subjects.filter(b=>b.perspectives.some(p=>p.kind==="opportunity")),bur=subjects.filter(b=>b.perspectives.some(p=>p.kind==="burden"));
      const samePathPairs=opp.flatMap(a=>bur.flatMap(b=>{
        const ap=uniq(a.perspectives.filter(p=>p.kind==="opportunity").flatMap(p=>p.pathIds));
        const bp=uniq(b.perspectives.filter(p=>p.kind==="burden").flatMap(p=>p.pathIds));
        const shared=overlap(ap,bp);return shared.length?[{opportunityMeaningId:a.id,burdenMeaningId:b.id,pathIds:shared}]:[];
      }));
      const flowSteps:UnitStory["flowSteps"]=[];
      const paired=new Set<string>();
      for(const pair of samePathPairs){
        flowSteps.push({kind:"same_path_opportunity_and_burden",meaningIds:[pair.opportunityMeaningId,pair.burdenMeaningId],pathIds:pair.pathIds});
        paired.add(pair.opportunityMeaningId);paired.add(pair.burdenMeaningId);
      }
      for(const b of subjects.filter(b=>!paired.has(b.id)))flowSteps.push({kind:"independent_subject",meaningIds:[b.id],pathIds:b.directPathIds});
      for(const b of bindings.filter(b=>b.role==="annual_transition"))flowSteps.push({kind:"path_bound_annual_transition",meaningIds:[b.id],pathIds:b.directPathIds});
      const st:UnitStory={unitId,annualAnchorIds:clone(u.annualAnchorIds),subjectMeaningIds:subjects.map(b=>b.id),
        qualificationMeaningIds:bindings.filter(b=>b.role!=="annual_subject"&&b.role!=="annual_transition").map(b=>b.id),
        transitionMeaningIds:bindings.filter(b=>b.role==="annual_transition").map(b=>b.id),
        flowSteps,supportingClaimIds:uniq(s.supportingJudgments.filter(j=>j.unitId===unitId).flatMap(j=>j.claimIds).filter(id=>allowed.has(id))),
        perspectives:{opportunityMeaningIds:opp.map(b=>b.id),burdenMeaningIds:bur.map(b=>b.id),samePathPairs,
          relationship:samePathPairs.length?"same_path_perspectives":opp.length&&bur.length?"coexisting_no_causal_link":opp.length||bur.length?"one_perspective":"none"}};
      story.units.push(st);base.meanings.push(...bindings);
    }
    invariant(group.kind==="single" ? !group.connectionIds.length : !!group.connectionIds.length,"group without explicit connections");
    for(const id of story.connectionIds){
      const c=connections.get(id);
      invariant(c && !seenConnections.has(id) && c.unitIds.every(u=>group.unitIds.includes(u)),"connection outside group");
      seenConnections.add(id);
      invariant(c.effect==="not_determined" && c.path.edges.some(e=>e.from===c.edge.from&&e.to===c.edge.to&&e.effect===c.edge.effect),"missing actual connection edge");
      const cid=JSON.stringify([c.edge.from,c.edge.to,c.edge.effect]);
      let row=base.connections.find(x=>x.id===cid);
      if(!row){row={id:cid,edge:clone(c.edge),bindings:[],effect:"not_determined"};base.connections.push(row);}
      row.bindings.push({connectionId:c.id,unitIds:clone(c.unitIds),pathId:register(c.path,"direct_connection"),factIds:clone(c.factIds),originIds:clone(c.originIds)});
    }
    // Validate only the supplied explicit graph; never make inferred pairwise
    // connections from a connected component. A malformed component is not copyable.
    if(group.kind==="composite"){
      const visited=new Set([group.unitIds[0]]);
      let changed=true;
      while(changed){changed=false;for(const id of story.connectionIds){
        const c=connections.get(id)!;
        if(c.unitIds.some(u=>visited.has(u)))for(const u of c.unitIds)if(!visited.has(u)){visited.add(u);changed=true;}
      }}
      invariant(visited.size===group.unitIds.length,"disconnected source composite group");
    }
    base.groups.push(story);
  }
  invariant((s.coreJudgment.status==="parallel"&&base.groups.length>1)
    ||(s.coreJudgment.status==="composite"&&base.groups.length===1&&base.groups[0].kind==="composite")
    ||(s.coreJudgment.status==="single"&&base.groups.length===1&&base.groups[0].kind==="single"),"inconsistent semantic group status");
  invariant(covered.size===allowed.size && [...allowed].every(id=>covered.has(id)),"uncovered allowed claim");
  invariant(seenConnections.size===s.judgmentConnections.length,"uncovered semantic connection");
  base.excluded=s.claims.filter(c=>!allowed.has(c.id)).map(c=>({claimId:c.id,reason:"not_authorized"}));
  base.pathLedger=[...ledger.values()];
  // Expression sharing is only lexical deduplication. Each actual unit/carrier,
  // qualifier, temporal tag and explicit edge remains independently traceable.
  const tasks=new Map<ClaimCode,ExpressionTask>();
  for(const b of base.meanings){
    const task:ExpressionTask=tasks.get(b.code)??{id:b.code,code:b.code,role:b.role,bindingIds:[],mode:"one_scope",
      delivery:b.role==="annual_subject"?"annual_subject":"adjunct_not_separate_claim",directFactIds:[],backgroundFactIds:[],relatedMatchFactIds:[],counterFactIds:[],
      evidenceMentionOriginIds:[],contextMentionOriginIds:[]};
    task.bindingIds.push(b.id);
    if(task.bindingIds.length>1){task.mode="shared_wording_separate_scopes";base.omissions.push({bindingId:b.id,claimIds:b.claimIds,reason:"shared_wording_only_distinct_scopes_retained"});}
    tasks.set(b.code,task);
  }
  const inFlow=(t:ExpressionTask)=>t.role==="annual_subject"||t.role==="annual_transition";
  // Stable code order is presentation serialization only. Every core unit is
  // covered. The grouping/priority never changes with order or evidence count.
  const bindings=new Map(base.meanings.map(b=>[b.id,b]));
  const flowMeaningOrder=base.groups.flatMap(g=>g.units.flatMap(u=>u.flowSteps.flatMap(step=>step.meaningIds)));
  const detailMeaningOrder=base.groups.flatMap(g=>g.units.flatMap(u=>u.qualificationMeaningIds));
  // Multiple scopes sharing a code get a single expression task, not a
  // single semantic unit. Ordering follows the story beats, not their ID/count.
  const expressionOrder=[...new Set([...flowMeaningOrder,...detailMeaningOrder].map(id=>bindings.get(id)!.code))];
  const all=expressionOrder.map(code=>tasks.get(code)!);
  invariant(all.length===tasks.size,"missing expression task");
  const origins=new Map<string,NarrativePlan["originLedger"][number]>();
  for(const t of all){
    const bs=t.bindingIds.map(id=>bindings.get(id)!);
    const ps=bs.flatMap(b=>b.provenance);
    const pathFacts=(ids:readonly string[])=>ids.flatMap(id=>ledger.get(id)!.path.factIds);
    t.directFactIds=knownFacts(pathFacts(bs.flatMap(b=>b.directPathIds)));
    // Only context attached to this authorized expression. Whole natal data
    // is not poured into each explanation. Analogues are never annual paths.
    t.backgroundFactIds=knownFacts(ps.flatMap(p=>[
      ...(p.j01Evidence?.conditionFactIds??[]),
      ...pathFacts(t.code==="existing_structure_reconnected"?p.annualInteractions.flatMap(a=>a.backgroundPathIds):[]),
    ]));
    t.relatedMatchFactIds=knownFacts(ps.flatMap(p=>p.j01Evidence?.relatedMatchFactIds??[]));
    t.counterFactIds=knownFacts(ps.flatMap(p=>[
      ...(p.j01Evidence?.counterPaths.flatMap(q=>q.factIds)??[]),
      ...pathFacts(t.code==="annual_counter_direction"?p.annualInteractions.flatMap(a=>a.counterPathIds):[]),
    ]));
  }
  // Allocate mention ownership by source origin, not path/claim count. Direct
  // evidence gets the mention before contextual evidence if they overlap.
  for(const scope of ["direct","context"] as const)for(const t of all){
    const refs=uniq((scope==="direct"?t.directFactIds:[...t.backgroundFactIds,...t.relatedMatchFactIds,...t.counterFactIds])
      .flatMap(id=>evidenceFacts.get(id)!.originIds));
    for(const oid of refs){
      let o=origins.get(oid);
      if(!o){o={originId:oid,mentionOwnerExpressionId:t.id,mentionScope:scope,referencedByExpressionIds:[]};origins.set(oid,o);
        (scope==="direct"?t.evidenceMentionOriginIds:t.contextMentionOriginIds).push(oid);}
      if(!o.referencedByExpressionIds.includes(t.id))o.referencedByExpressionIds.push(t.id);
    }
  }
  base.expressions=all;base.originLedger=[...origins.values()];
  base.scenes=scenesFor(base.meanings,context);
  base.titleIntent={mode:source.status==="parallel"?"summarize_parallel_without_rank":source.status==="composite"?"summarize_connected":"summarize_single",
    groups:base.groups.map(g=>({groupId:g.groupId,subjectMeaningIds:g.units.flatMap(u=>u.subjectMeaningIds),
      qualificationMeaningIds:g.units.flatMap(u=>u.qualificationMeaningIds),transitionMeaningIds:g.units.flatMap(u=>u.transitionMeaningIds)})),newMeaningAllowed:false};
  base.body={arrangement:source.status==="parallel"?"parallel_threads_no_priority":source.status==="composite"?"connected_threads_direct_edges_only":"single_thread",
    paragraphs:[{role:"annual_flow",expressionIds:all.filter(inFlow).map(t=>t.id),groupIds:base.groups.map(g=>g.groupId),connectionTraceIds:base.connections.map(c=>c.id),beats:base.groups.map(g=>({groupId:g.groupId,unitIds:g.units.map(u=>u.unitId),connectionIds:g.connectionIds,mode:g.mode}))},
      {role:"context_change_and_synthesis",expressionIds:all.filter(t=>!inFlow(t)).map(t=>t.id),sceneMeaningIds:base.scenes.map(p=>p.meaningId),
        closingGroupIds:base.groups.map(g=>g.groupId),closingMeaningIds:base.groups.flatMap(g=>g.units.flatMap(u=>u.subjectMeaningIds)),
        beats:base.groups.map(g=>({groupId:g.groupId,qualificationMeaningIds:g.units.flatMap(u=>u.qualificationMeaningIds),
          sceneMeaningIds:base.scenes.filter(p=>bindings.get(p.meaningId)!.groupId===g.groupId).map(p=>p.meaningId)}))}],
    compression:"express_each_task_once_combine_only_shared_wording_keep_scope_qualifiers",detailedPathEnumeration:"reference_only_not_required_in_prose",evidenceNarration:"mention_origin_once_reuse_qualifiers_without_repeating_evidence",sceneNarration:"one_illustrative_scene_per_shared_axis_where_relevant",closingAddsNewMeaning:false};
  return base;
}

