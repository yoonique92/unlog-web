import type { AnnualRoleClause } from "./annualRolePreview";
import type { AnnualRoleCandidate } from "./annualRoleExtension";
import type { ClaimCode } from "./judgmentCriteriaTypes";
import type { NarrativePlan, MeaningBinding, ScenePermission } from "./narrativePlanTypes";
import type { CopyTrace, PreviewCopyResult } from "./copyResultTypes";
import { makePreviewScope, mayDefer, validatePreviewScope } from "./previewScope";
import { UNLOG_READING_POLICY } from "../fortuneCopy/readingPolicy";
import { validateFortuneVoice } from "../fortuneCopy/voiceValidation";

const uniq=<T>(xs:readonly T[])=>[...new Set(xs)];
const size=(s:string)=>Array.from(s).length;
const policy=UNLOG_READING_POLICY.content.free_yearly;
type Family="role"|"activity"|"peer"|"share";
type Unit={groupId:string;unitId:string;family:Family;ms:MeaningBinding[]};
type Draft={text:string;ms:MeaningBinding[];role:CopyTrace["role"];scenes:ScenePermission[];summaryMs?:MeaningBinding[];clauses?:{text:string;ms:MeaningBinding[]}[];annualRoleClauses?:AnnualRoleClause[]};
type Style="standard"|"concise"|"explained";
const roleCodes:ClaimCode[]=["external_requirements","support_path_for_external_requirements"];
const activityCodes:ClaimCode[]=["activity_to_resource_path","output_consumption","resource_commitment_and_capacity"];
const knowledgeCodes:ClaimCode[]=["selective_knowledge_support","established_knowledge_support"];
const activityFlavors:ClaimCode[]=["creation_completion_activity","expression_improvement_activity"];
const shareCodes:ClaimCode[]=["shared_resource_allocation","shared_resource_allocation_perspective","similar_role_independent_share"];
const transitions:ClaimCode[]=["annual_connection_added","existing_structure_reconnected"];
const conditions:ClaimCode[]=["support_under_control_or_drain_context","support_and_drain_control_context","support_with_control_direction","rooted_support_with_activity_resource_path"];
const has=(ms:MeaningBinding[],c:ClaimCode)=>ms.some(m=>m.code===c);
const withCodes=(ms:MeaningBinding[],codes:ClaimCode[])=>ms.filter(m=>codes.includes(m.code));
const unitFamily=(ms:MeaningBinding[]):Family|null=>{
  if(roleCodes.every(c=>has(ms,c)))return "role";
  if(activityCodes.every(c=>has(ms,c)))return "activity";
  if(has(ms,"support_and_peer_basis"))return "peer";
  if(has(ms,"shared_resource_allocation"))return "share";
  return null;
};
const timeModifier=(ms:MeaningBinding[])=>has(ms,"annual_connection_added")&&has(ms,"existing_structure_reconnected")?"새롭게 또는 다시 ":
  has(ms,"annual_connection_added")?"새롭게 ":has(ms,"existing_structure_reconnected")?"다시 ":"";
const contextPhrases:Record<string,{role:string;activity:string;peer:string;share:string}>={
  study_and_assignments:{role:"과제를 준비하거나 공부할 때",activity:"과제나 공부에서",peer:"자기 공부나 과제를 해나갈 때",share:"함께 쓰는 자료나 준비물"},
  preparation_and_learning:{role:"취업을 준비하며 공부할 때",activity:"준비 과정에서",peer:"자신의 준비를 이어갈 때",share:"함께 쓰는 준비물"},
  current_work_and_responsibilities:{role:"업무에서 맡은 역할을 해낼 때",activity:"업무에서",peer:"자신이 맡은 일을 해나갈 때",share:"함께 쓰는 업무 자료나 물품"},
  current_work_and_preparation:{role:"일이나 준비를 할 때",activity:"일이나 준비 과정에서",peer:"스스로 일과 준비를 이어갈 때",share:"함께 쓰는 준비물"},
  projects_and_existing_work:{role:"프로젝트나 기존 작업을 이어갈 때",activity:"프로젝트나 기존 일에서",peer:"자신의 프로젝트를 해나갈 때",share:"함께 쓰는 작업 자료나 물품"},
  household_tasks_and_resources:{role:"집안일을 맡아 할 때",activity:"집안일에서",peer:"자신이 맡은 집안일을 해나갈 때",share:"함께 쓰는 생활 물품"},
  daily_activities_and_existing_commitments:{role:"일상이나 기존 약속을 챙길 때",activity:"일상에서",peer:"자신의 일을 이어갈 때",share:"함께 쓰는 물품"},
  shared_plans_or_resources:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"함께하는 계획이나 쓸 몫"},
  existing_joint_preparations_or_resources:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"공동 준비에 필요한 것"},
  shared_household_resources_or_plans:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"함께 쓰는 생활비나 공동 준비물"},
};
const compactRoleScene:Record<string,string>={
  study_and_assignments:"과제와 공부에",preparation_and_learning:"취업 준비에",current_work_and_responsibilities:"업무에",current_work_and_preparation:"일과 준비에",
  projects_and_existing_work:"프로젝트에",household_tasks_and_resources:"집안일에",daily_activities_and_existing_commitments:"일상에"
};
const compactShareScene:Record<string,string>={
  shared_plans_or_resources:"공동 비용",existing_joint_preparations_or_resources:"공동 준비 비용",shared_household_resources_or_plans:"공동 생활비",
  study_and_assignments:"공동 준비물",preparation_and_learning:"공동 준비물",current_work_and_responsibilities:"공동 업무 물품",current_work_and_preparation:"공동 준비물",
  projects_and_existing_work:"공동 작업 물품",household_tasks_and_resources:"공동 생활 물품",daily_activities_and_existing_commitments:"공동 물품"
};
const generic={role:"맡은 일에",activity:"해온 일에서",peer:"스스로 해나갈 일에도",share:"함께 쓰는 것"};

function render(p:NarrativePlan,style:Style,withScenes:boolean):PreviewCopyResult {
  const r:PreviewCopyResult={
    version:"UNLOG_COPY_RESULT_V1",source:{narrativeVersion:p.version,semanticVersion:p.source.semanticVersion,year:p.source.year,state:p.state,ranking:p.source.ranking},
    status:"needs_review",wordingDetail:style,title:null,body:null,paragraphs:[],characters:{title:0,body:0},traces:[],appliedScenes:[],omittedScenes:[],integrated:[],
    omissions:p.omissions,excluded:p.excluded,unexpressedMeaningIds:p.meanings.map(m=>m.id),allowedClaimIds:p.allowedClaimIds,
    prohibitedClaims:p.prohibitedClaims,limitations:p.limitations,unresolved:p.unresolved,
    validation:{readingVersion:UNLOG_READING_POLICY.version,voiceAuthority:UNLOG_READING_POLICY.voiceAuthority,errors:[],voiceIssues:[],qualitativeReview:"required_not_certified"},reasons:[],
    previewScope:makePreviewScope(p,[])
  };
  if(p.state==="blocked"||p.state==="limited"){r.status=p.state;r.reasons=["no_authorized_claims",...p.limitations];return r;}
  const expanded=!!p.annualRolePreview, candidates=p.annualRolePreview?.candidates??[];
  const units:Unit[]=[], unsupported:string[]=[];
  for(const g of p.groups)for(const u of g.units){
    const ms=p.meanings.filter(m=>m.groupId===g.groupId&&m.unitId===u.unitId);
    const family=unitFamily(ms);
    if(!family){unsupported.push(u.unitId);continue;}
    units.push({groupId:g.groupId,unitId:u.unitId,family,ms});
  }
  if(unsupported.length){r.validation.errors=["unsupported_preview_unit"];r.reasons=[...r.validation.errors];return r;}
  const familyUnits=(family:Family)=>units.filter(u=>u.family===family);
  const all=(us:Unit[])=>us.flatMap(u=>u.ms);
  const roleUs=familyUnits("role"),actUs=familyUnits("activity"),peerUs=familyUnits("peer"),shareUs=familyUnits("share");
  const role=roleUs.length>0,activity=actUs.length>0,peer=peerUs.length>0;
  const share=has(p.meanings,"shared_resource_allocation");
  const creating=has(p.meanings,"creation_completion_activity");
  const rooted=has(p.meanings,"rooted_support_with_activity_resource_path");
  const drain=has(p.meanings,"support_under_control_or_drain_context"), mixed=has(p.meanings,"support_and_drain_control_context");
  const brief=style!=="standard";
  const emitted=new Set<string>(), sceneKeys=new Set<string>(),sceneAxes=new Set<string>();
  const paragraphs:[Draft[],Draft[]]=[[],[]];
  // A clause owns only the meanings that its authored predicate actually expresses.
  // Conjunctions, illustrations and title references never own annual meaning.
  type Clause={text:string;ms:MeaningBinding[];extension?:AnnualRoleClause[]};
  const newDelivered=new Set<string>();
  // Scope each new predicate to the actual candidate group and units. No new
  // finding IDs are manufactured and no legacy IDs are attached to a new path.
  const extensionsFor=(ms:MeaningBinding[],kind:AnnualRoleCandidate["kind"])=>candidates.filter(c=>c.kind===kind&&ms.some(m=>m.groupId===c.groupId&&c.unitIds.includes(m.unitId)));
  const extensionParts=(text:string,cs:AnnualRoleCandidate[],part:AnnualRoleClause["part"]):AnnualRoleClause[]=>{
    const groups=new Map<string,AnnualRoleCandidate[]>();
    for(const c of cs){const key=c.id+"|"+part;if(newDelivered.has(key))continue;newDelivered.add(key);groups.set(c.groupId,[...(groups.get(c.groupId)??[]),c]);}
    return [...groups].map(([groupId,items])=>({text,part,groupId,candidateIds:items.map(c=>c.id),unitIds:uniq(items.flatMap(c=>c.unitIds))}));
  };
  const expandedClause=(text:string,ms:MeaningBinding[],codes:ClaimCode[],cs:AnnualRoleCandidate[],part:AnnualRoleClause["part"]):Clause=>({text,ms:withCodes(ms,codes),extension:extensionParts(text,cs,part)});
  const clause=(text:string,ms:MeaningBinding[],codes:ClaimCode[]):Clause=>({text,ms:withCodes(ms,codes)});
  const add=(n:1|2,parts:Clause[],scene:ScenePermission[]=[],role:CopyTrace["role"]="annual_flow")=>{
    const selected=parts.map(c=>({text:c.text,ms:c.ms.filter(m=>!emitted.has(m.id)&&!mayDefer(m,p))}));
    for(const c of selected)for(const m of c.ms)emitted.add(m.id);
    const ms=selected.flatMap(c=>c.ms);
    const extension=parts.flatMap(c=>c.extension??[]);
    if(ms.length||extension.length)paragraphs[n-1].push({text:parts.map(c=>c.text).join(""),ms,role,scenes:scene,clauses:selected,...(extension.length?{annualRoleClauses:extension}:{})});
  };
  const explain=(n:1|2,text:string,ms:MeaningBinding[],scenes:ScenePermission[]=[])=>{
    paragraphs[n-1].push({text,ms,role:"synthesis",scenes});
  };
  const groupBy=(us:Unit[],signature:(u:Unit)=>string)=>{
    const groups=new Map<string,Unit[]>();
    for(const u of us){const key=signature(u);groups.set(key,[...(groups.get(key)??[]),u]);}
    return [...groups.values()];
  };
  const pickScene=(ms:MeaningBinding[],family:Family,allowGeneric=false)=>{
    const axes=family==="role"?["requirements","learning_and_support"]:family==="activity"?["activity_and_output"]:family==="peer"?["independent_activity_with_support"]:["shared_allocation"];
    const allowed=p.scenes.filter(s=>ms.some(m=>m.id===s.meaningId)&&axes.includes(s.axis)&&!sceneAxes.has(s.axis)&&!sceneKeys.has(s.context?.scene??s.genericScene));
    const s=withScenes?allowed.find(s=>s.context&&contextPhrases[s.context.scene])??(allowGeneric?allowed.find(s=>!s.context):undefined):undefined;
    if(s){sceneKeys.add(s.context?.scene??s.genericScene);sceneAxes.add(s.axis);return {text:s.context?contextPhrases[s.context.scene][family]:generic[family],scenes:[s]};}
    return {text:generic[family],scenes:[] as ScenePermission[]};
  };
  const knowledgeSignature=(u:Unit)=>[has(u.ms,"established_knowledge_support"),has(u.ms,"selective_knowledge_support"),timeModifier(u.ms)].join("|");
  const knowledgeClusters=(us:Unit[])=>groupBy(us,knowledgeSignature);
  // Transition belongs to its own role/peer/activity scope, not the year or person.
  const transitionWords=(ms:MeaningBinding[])=>has(ms,"annual_connection_added")&&has(ms,"existing_structure_reconnected")?"새롭게 또는 다시":
    has(ms,"annual_connection_added")?"새롭게":has(ms,"existing_structure_reconnected")?"다시":"";
  const roleEstablished=has(all(roleUs),"established_knowledge_support"), roleSelective=has(all(roleUs),"selective_knowledge_support");
  const peerEstablished=has(all(peerUs),"established_knowledge_support"), peerSelective=has(all(peerUs),"selective_knowledge_support");
  const roleNew=has(all(roleUs),"annual_connection_added"),roleAgain=has(all(roleUs),"existing_structure_reconnected");
  const peerNew=has(all(peerUs),"annual_connection_added"),peerAgain=has(all(peerUs),"existing_structure_reconnected");
  const actNew=has(all(actUs),"annual_connection_added"),actAgain=has(all(actUs),"existing_structure_reconnected");
  const roleLead=roleNew&&roleAgain?"배운 지식과 필요한 도움을":roleNew&&roleEstablished?"배운 지식을 새로":roleAgain?"필요한 도움을 다시":"지식과 도움을";
  const peerLead=peerNew&&peerEstablished?"내 일에도 배운 지식을":peerNew&&peerSelective?"내 일에도 새로운 도움을":peerAgain&&peerEstablished?"내 일에 익힌 지식을 다시":"내 일에도 필요한 도움을";
  let title:string;
  // Titles are built from actual scope-specific transitions and activities.
  // No group count, chronological ordering or rank is inferred.
  if(role&&activity){
    if(creating)title="도움을 골라 쓰고 만들어 낸 결과도 다시 활용할 수 있는 해";
    else if(roleEstablished&&!roleSelective)title="배운 지식을 새로 적용하고 기존 작업도 다시 활용하는 해";
    else title=(drain? "부담이 따르는 일에 도움을 골라 쓰고 ":"도움을 골라 쓰면서 ")+(share?"작업과 공동 배분도 살피는 해":"다듬은 결과를 다시 활용하는 해");
  }else if(role&&peer){
    if(roleNew&&roleAgain)title=(mixed?"지원과 부담 속 ":"")+roleLead+" 맡은 일과 내 일에 쓰는 해";
    else if(roleNew&&peerAgain)title=peerNew?"맡은 일과 내 일에 배운 지식을 새로 쓰고 도움도 다시 활용하는 해":"맡은 일에는 배운 지식을 새로, "+(peerEstablished?"내 일에는 다시 활용하는 해":"내 일에는 도움을 다시 쓰는 해");
    else if(roleNew&&peerNew)title="맡은 일에 배운 지식을 쓰고 "+(peerSelective?"내 일에도 새 도움을 활용하는 해":"내 일과 함께 쓸 몫도 살피는 해");
    else if(roleAgain&&peerAgain)title=(mixed?"지원과 부담이 함께 있어 ":"부담이 따르는 가운데 ")+(roleEstablished?"배운 것을":"도움을")+" 맡은 일과 내 일에 다시 쓰는 해";
    else title="맡은 일에 필요한 지식을 활용하며 "+peerLead+" 쓰는 해";
  }else if(activity){
    const lead=actNew&&actAgain?"새로 활용할 작업과 다시 활용할 작업을":actNew?"만들고 다듬은 결과를 새롭게":creating?"만들고 다듬은 결과를 다시":"해온 작업을 다시";
    if(actNew&&actAgain)title=creating?"만들고 다듬은 결과는 새로, 해온 작업은 다시 활용하는 해":"작업 결과를 새로 쓰고 다시 쓰며 함께 쓸 몫도 조율하는 해";
    else if(rooted&&share)title="기존 기반으로 작업을 다시 활용하고 함께 쓸 몫을 조율하는 해";
    else if(share)title=lead+" 활용하며 함께 쓸 몫도 조율하는 해";
    else title=lead+" 활용하되 필요한 시간과 노력도 함께 살피는 해";
  }else if(role){
    title=roleNew&&roleAgain?"부담이 따르는 일에 배운 지식과 필요한 도움을 활용하는 해":
      roleEstablished?"맡은 일을 감당할 때 배워 둔 내용을 새롭게 활용하는 해":"부담이 따르는 일을 감당할 때 필요한 도움을 다시 쓰는 해";
  }else if(peer)title="스스로 하는 일에 필요한 지식과 도움을 활용하는 해";
  else title="공동으로 쓰는 몫을 조율하되 각자의 몫도 함께 살피는 해";
  if(expanded){
    const p1=candidates.some(c=>c.kind==="P1-F"),p2=candidates.some(c=>c.kind==="P2"),newRole=candidates.some(c=>c.kind==="P1-S"&&c.surface?.familyBackground.status!=="natal_surface_present"&&c.surface?.familyBackground.status!=="daeun_surface_only");
    // Summary names only functions present in the actual scoped plan.
    if(p1&&p2)title="자신의 방식으로 결과를 만들며 그에 따르는 요구도 살피는 해";
    else if(p1&&newRole)title="쌓아 온 실력을 활용하며 결과에 따른 기준도 새롭게 살피는 해";
    else if(p1)title=share?"작업 결과에 따르는 책임과 공동 비용을 함께 살피는 해":"해온 일을 표현하고 다듬으며 결과에 따르는 책임도 살피는 해";
    else if(p2)title="작업 방식이 요구에 대응할 수 있고 결과의 부담도 함께 있는 해";
    else if(newRole)title="익힌 지식을 활용하며 기준과 요구의 새로운 측면이 나타나는 해";
  }
  // A single topic descriptor is mapped to its own authored clause. Use the
  // same clause structure in each context so evidence ownership stays stable.
  const year=p.source.year+"년에는 ";
  const knowledgeSentence=(us:Unit[],family:"role"|"peer",n:1|2,first:boolean)=>{
    if(!us.length)return;
    const ms=all(us),scene=pickScene(ms,family,false);
    const clusters=expanded?groupBy(us,u=>knowledgeSignature(u)+"|"+extensionsFor(u.ms,"P1-S").map(c=>c.id).join("|")):knowledgeClusters(us);
    const prefix=first?year:p.state==="parallel"?"별도로 ":"또 ";
    const locus=scene.scenes.some(s=>s.context)?scene.text:family==="role"?"맡은 일을 할 때":"스스로 하는 일에도";
    const parts:Clause[]=[];
    const origin=first&&family==="role"?withCodes(p.meanings,["support_under_control_or_drain_context","support_and_drain_control_context"]):[];
    if(origin.length)parts.push(clause(expanded?(mixed?"본래 지원과 부담이 함께 있는 사주로, ":"본래 요구와 부담이 따르는 사주로, "):(mixed?"본래 도움을 받는 면과 일을 감당하는 부담이 함께 있어, ":"본래 부담이나 제약이 따르는 사주로, "),origin,conditions));
    const phrase=(m:MeaningBinding[])=>{
      const t=transitionWords(m),time=t?t+" ":"";
      if(has(m,"established_knowledge_support")&&has(m,"selective_knowledge_support"))return "익힌 지식을 "+time+"적용하거나 필요한 도움도 골라 "+time+"쓸";
      if(has(m,"established_knowledge_support"))return (expanded?"배워 둔 방법을 ":"익힌 지식을 ")+time+"쓸";
      if(has(m,"selective_knowledge_support"))return (expanded?"필요한 조언이나 요령을 골라 ":"필요한 지식이나 도움을 골라 ")+time+"쓸";
      return "지식이나 도움을 "+time+"활용할";
    };
    clusters.forEach((cluster,i)=>{
      const m=all(cluster),last=i===clusters.length-1;
      const text=(i===0?prefix+locus+" ":"별도로 ")+phrase(m)+(last?" 수 있어요.":" 수 있고, ");
      const surface=family==="role"?extensionsFor(m,"P1-S"):[];
      if(surface.length){
        const fresh=surface.every(c=>c.surface?.familyBackground.status==="hidden_known_to_annual_surface"||c.surface?.familyBackground.status==="absent_in_known_background_surface");
        const surfaceText=fresh?"올해 운에는 기준과 책임의 측면도 새로 나타나며, ":"기존과 다른 성격의 요구도 운에 나타나며, ";
        parts.push(expandedClause(surfaceText,[],[],surface,"function"));
        parts.push(clause((i===0?locus+" ": "별도로 ")+(has(m,"established_knowledge_support")?"배워 둔 방법을 "+(transitionWords(m)?transitionWords(m)+" ":"")+"쓸":phrase(m))+(last?" 수 있어요.":" 수 있고, "),m,[...roleCodes,"support_and_peer_basis",...knowledgeCodes,...transitions]));
      }else parts.push(clause(text,m,[...roleCodes,"support_and_peer_basis",...knowledgeCodes,...transitions]));
    });
    add(n,parts,scene.scenes);
    // Specific illustrations are available only through the existing scene
    // permission. They are not additional annual judgments or outcome claims.
    if((!expanded||!candidates.length)&&(!brief||style==="explained")&&withScenes&&family==="role"&&activity&&!scene.scenes.length&&has(ms,"selective_knowledge_support")){
      const example=p.scenes.find(s=>!s.context&&s.axis==="learning_and_support"&&ms.some(m=>m.id===s.meaningId)&&!sceneAxes.has(s.axis)&&!sceneKeys.has(s.genericScene));
      if(example){sceneKeys.add(example.genericScene);sceneAxes.add(example.axis);
        explain(n,"가령 필요한 자료나 설명을 참고하는 식이에요.",withCodes(ms,knowledgeCodes),[example]);}
    }
  };
  // Natal qualifiers are scoped by family; common origin wording is expressed
  // once, while the control constraint is attached only to support units.
  const background=(n:1|2,part:"origin"|"control"|"both"="both")=>{
    const ms=withCodes(p.meanings,["support_under_control_or_drain_context","support_and_drain_control_context"]);
    if(ms.length&&part!=="control"){
      const text=mixed? (brief?"도움을 받는 면과 일을 감당하는 부담이 함께 있는 사주예요.":"본래 도움을 받는 면과 일을 감당하는 부담이 함께 있는 사주예요."):
        "본래 일을 감당할 때 부담이나 제약이 따르는 사주예요.";
      add(n,[clause(text,ms,conditions)],[],"qualification");
    }
    const control=withCodes(p.meanings,["support_with_control_direction"]);
    if(control.length&&part!=="origin"){
      const roleControl=control.some(m=>roleUs.some(u=>u.unitId===m.unitId)),peerControl=control.some(m=>peerUs.some(u=>u.unitId===m.unitId));
      const target=roleControl&&peerControl?"맡은 일이나 자기 일의":peerControl?"자기 일의":"맡은 일의";
      const text=brief?"다만 도움에도 제약이 따르지요.":"다만 도움을 받는다고 "+target+" 책임과 부담 자체가 사라지는 것은 아니에요.";
      const surface=expanded?extensionsFor(control,"P1-S"):[];
      if(surface.length)add(n,[expandedClause("다만 도움에도 제약이 있어 요구가 수월해진다고 볼 수는 없어요.",control,["support_with_control_direction"],surface,"counter")],[],"qualification");
      else add(n,[clause(expanded?(brief?"다만 활용할 수 있는 도움에도 제한이 따릅니다.":"다만 도움만으로 요구를 감당하기는 어려울 수 있어요."):text,control,["support_with_control_direction"])],[],"qualification");
    }
  };
  const activitySignature=(u:Unit)=>[transitionWords(u.ms),has(u.ms,"creation_completion_activity"),has(u.ms,"expression_improvement_activity"),has(u.ms,"rooted_support_with_activity_resource_path")].join("|");
  const activitySentence=(n:1|2,first:boolean)=>{
    if(!actUs.length)return;
    // Merge descriptions only when time tags match; different activity facets
    // are named and kept in their own fragment, with each scope's cost.
    const groups=groupBy(actUs,u=>transitionWords(u.ms)+(expanded&&extensionsFor(u.ms,"P2").length?"|P2":""));
    const sharedParts:Clause[]=[],activityScenes:ScenePermission[]=[];
    groups.forEach((group,i)=>{
      const ms=all(group),newWork=has(ms,"creation_completion_activity"),improve=has(ms,"expression_improvement_activity");
      const scene=pickScene(ms,"activity",newWork&&!brief);
      const genericScene=scene.scenes[0]&&!scene.scenes[0].context;
      const illustration=genericScene&&!brief&&newWork;
      const context=scene.scenes.some(s=>s.context)?scene.text+" ":"";
      const prefix=(first&&i===0?year:i>0?"별도로 ":p.state==="parallel"?"한편 ":"")+context;
      const distinct=groupBy(group,activitySignature);
      const scopedP1=expanded?extensionsFor(ms,"P1-F"):[],scopedP2=expanded?extensionsFor(ms,"P2"):[];
      const verbs=expanded?newWork&&improve?"결과물을 만들거나 작업을 다듬은":newWork?"만들어 완성한":improve?"생각을 표현하거나 작업을 다듬은":"해온 일의":newWork&&improve?(illustration?"자료를 만들어 완성하거나 의견을 정리하고 작업을 다듬은":"만들어 완성한 것과 표현하고 다듬은"):
        newWork?"만들어 완성한":improve?"생각을 표현하거나 기존 작업을 다듬은":"해온 일의";
      const transition=transitionWords(ms);
      const root=has(ms,"rooted_support_with_activity_resource_path")?"본래 갖춘 기반으로 ":"";
      const independent=distinct.length>1||new Set(group.map(u=>u.groupId)).size>1;
      const hasPartialCreation=newWork&&improve&&group.some(u=>!has(u.ms,"creation_completion_activity"));
      const scopedActivity=hasPartialCreation?(illustration?"일부에서 자료를 만들어 완성한 결과와 여러 활동에서 표현하고 다듬은 결과를 ":"일부에서 만들어 완성한 결과와 여러 활동에서 표현하고 다듬은 결과를 "):
        (independent&&groups.length===1?"서로 다른 활동에서도 ":"")+verbs+" 결과를 ";
      const core=prefix+root+scopedActivity+(transition?transition+" ":"");
      const mainCodes:ClaimCode[]=["activity_to_resource_path",...activityFlavors,...transitions,"rooted_support_with_activity_resource_path"];
      const costCodes:ClaimCode[]=["output_consumption","resource_commitment_and_capacity"];
      const permission=scene.scenes.filter(s=>s.context||illustration);
      if(scopedP1.length||scopedP2.length){
        const components:Clause[]=[clause(core+"활용할 수 있고, ",ms,mainCodes)];
        if(scopedP1.length)components.push(expandedClause(scopedP2.length?"결과에 따르는 기준과 책임도 걸려 있어요. ":"결과에 따르는 기준과 책임도 함께 걸려 있어요. ",[],[],scopedP1,"function"));
        if(scopedP2.length)components.push(expandedClause((improve?"그중 만드는 활동은":"작업 방식은")+" 요구에 대응하는 데도 쓰일 수 있어요. ",[],[],scopedP2,"function"));
        if(scopedP2.length){
          // The wealth-to-officer alternative and actual resource-to-food control must both be verbalized when present.
          const constrained=scopedP2.some(c=>c.counterPaths.some(q=>q.edges.some(edge=>edge.effect==="wealth"&&q.memberIds.at(-1)===c.directPaths.find(z=>z.memberIds.length===2)?.memberIds[0])));
          components.push(expandedClause(constrained?"다만 결과가 요구를 뒷받침할 수 있고 지식도 제작을 제약할 수 있어요. ":"다만 결과가 요구를 뒷받침할 수도 있어요. ",[],[],scopedP2,"counter"));
        }
        if(scopedP1.length)components.push(expandedClause("활동과 요구가 부딪힐 수도 있어요. ",[],[],scopedP1,"counter"));
        components.push(clause("그만큼 시간과 수고가 들고 감당할 범위도 따릅니다.",ms,costCodes));
        add(n,components,permission);
      }else if(groups.length>1){
        const text=core+(i<groups.length-1?"활용할 수 있고, ":"활용할 수도 있어요. ");
        sharedParts.push(clause(text,ms,mainCodes));activityScenes.push(...permission);
      }else{
        const cost=brief?"시간과 노력이 들고 감당할 범위도 따릅니다.":"그 일에 시간과 노력이 들고, 감당할 수 있는 범위도 함께 걸려 있습니다.";
        add(n,[clause(core+"활용할 수 있지만, ",ms,mainCodes),clause(cost,ms,costCodes)],permission);
      }
    });
    if(groups.length>1&&sharedParts.length){
      const remaining=all(actUs).filter(m=>!emitted.has(m.id));
      sharedParts.push(clause(expanded?"이 활동에도 시간과 수고가 들고 감당할 범위가 따릅니다.":"각 활동에는 시간과 노력이 들고 감당할 범위도 따르지요.",remaining,["output_consumption","resource_commitment_and_capacity"]));
      add(n,sharedParts,activityScenes);
    }

  };
  const sharing=(n:1|2)=>{
    const ms=withCodes(p.meanings,shareCodes);
    if(!ms.length)return;
    const subjectUs=units.filter(u=>has(u.ms,"shared_resource_allocation")),subject=withCodes(all(subjectUs),["shared_resource_allocation","shared_resource_allocation_perspective"]);
    const peerView=withCodes(all(peerUs),["shared_resource_allocation_perspective"]);
    const ownMs=withCodes(ms,["similar_role_independent_share"]);
    const sc=pickScene(ms,"share",subject.length>0&&!brief);
    const genericScene=sc.scenes[0]&&!sc.scenes[0].context;
    const resource=expanded?(sc.scenes.some(s=>s.context)?(brief?compactShareScene[sc.scenes[0].context!.scene]??sc.text:sc.text):brief?"공동 비용이나 물품":"함께 쓰는 비용이나 물품"):sc.scenes.some(s=>s.context)?sc.text:genericScene&&!brief?"공동 준비물처럼 함께 쓸 몫":"함께 쓸 몫";
    const t=transitionWords(all(subjectUs));
    const parts:Clause[]=[];
    if(subject.length){
      const last=resource.charCodeAt(resource.length-1),particle=(last-44032)%28===0?"를":"을";
      // Sharing is a facet of some activity units, not automatically a
      // separate annual event or a property of every activity.
      const sharedActivities=actUs.filter(u=>subjectUs.some(x=>x.unitId===u.unitId&&x.groupId===u.groupId));
      const sharingLocus=!role&&actUs.length>1&&sharedActivities.length>0?
        (sharedActivities.length===actUs.length?"각 활동에서는 ":"일부 활동에서는 "):
        (p.state==="parallel"&&!role?"별도로 ":"");
      parts.push(clause(sharingLocus+resource+particle+" "+(t?t+" ":"")+(expanded&&brief?"배분할 ":"나누고 조율할 ")+(peerView.length?"수 있으며, ":"수 있어요."),[...subject,...withCodes(all(shareUs),transitions)],[...shareCodes,...transitions]));
    }
    if(peerView.length)parts.push(clause((subject.length?"자기 일에도 배분 조율이 따릅니다.":"자기 일을 할 때는 "+(sc.scenes.some(s=>s.context)?sc.text+"의 몫을":"공동으로 쓸 몫을")+" 조율할 수 있어요."),peerView,["shared_resource_allocation_perspective"]));
    if(ownMs.length)parts.push(clause(expanded?" 비슷한 역할에서도 각자의 몫은 남을 수 있지요.":" 비슷한 역할이라도 각자의 몫은 남을 수 있지요.",ownMs,["similar_role_independent_share"]));
    add(n,parts,sc.scenes.filter(s=>s.context||genericScene&&!brief&&subject.length>0));
  };
  // Bound opposition is expressed as the limitation of the relevant activity,
  // support or allocation, without repeating the title as a disclaimer.
  const counters=withCodes(p.meanings,["annual_counter_direction"]);
  const closing=(n:1|2)=>{
    if(!counters.length)return;
    const inFamily=(family:Family)=>familyUnits(family).some(u=>counters.some(m=>m.unitId===u.unitId));
    const work=inFamily("role")||inFamily("peer"),act=inFamily("activity"),allocation=inFamily("share")||counters.some(m=>units.some(u=>u.unitId===m.unitId&&has(u.ms,"shared_resource_allocation")));
    const partial=units.some(u=>!counters.some(m=>m.unitId===u.unitId));
    let text:string;
    if(work&&act)text="그렇다고 도움만으로 부담이 줄거나 작업이 성과로 이어진다고 단정할 수는 없습니다.";
    else if(work)text=peer?(roleEstablished&&peerEstablished?"배운 것을 활용해도 맡은 일과 자기 일의 부담이 얼마나 줄지는 불확실합니다.":"필요한 도움을 써도 맡은 일과 자기 일이 얼마나 수월해질지는 알 수 없습니다."):"도움을 얻을 수 있다는 것이 맡은 일 자체가 쉬워진다는 뜻은 아닙니다.";
    else if(act)text=(partial?"일부 작업에는 제약도 있어 ":"")+"시간과 노력을 들인 만큼 결과를 얻을 수 있을지는 불확실합니다.";
    else text="서로 나누고 조율해도 실제 배분 결과는 단정하기 어렵습니다.";
    if(allocation&&(work||act))text=brief? (work&&act?(mixed?"도움이 부담을 덜지, 작업과 배분이 뜻대로 될지는 불확실합니다.":rooted?"기반이 있어도 부담이 줄지, 성과와 배분은 어떨지 알 수 없어요.":"도움의 효과와 작업·배분의 실제 결과는 불확실합니다."):act?"작업 성과나 실제 배분 결과를 확정하기는 어렵습니다.":"도움의 효과와 실제 배분 결과는 확정하기 어렵습니다."):
      (work&&act?"도움이 부담을 덜지, 작업과 배분이 어떤 결과로 이어질지는 아직 확정할 수 없습니다.":act?"작업이 어떤 결과로 이어지고 실제 배분이 어떻게 될지는 확정하기 어렵습니다.":"도움을 받고 조율하더라도 실제로 얼마나 부담이 줄고 배분될지는 확정하기 어렵습니다.");
    // In a partially constrained plan, retain the explicit scope instead of
    // promoting an opposing path to a blanket judgment across all work.
    if(partial&&work)text="일부에는 제약도 있어 "+(act?"도움과 작업의 실제 결과는 확정하기 어렵습니다.":"도움이 얼마나 뜻대로 쓰일지는 알 수 없습니다.");
    if(partial&&act&&!work){
      const covered=actUs.filter(u=>counters.some(m=>m.unitId===u.unitId));
      const newOnly=covered.every(u=>has(u.ms,"annual_connection_added")&&!has(u.ms,"existing_structure_reconnected"));
      const againOnly=covered.every(u=>has(u.ms,"existing_structure_reconnected")&&!has(u.ms,"annual_connection_added"));
      const target=newOnly?"새로 활용할 활동":againOnly?"다시 활용할 활동":"일부 활동";
      text=target+"에는 제약도 있어 성과"+(allocation?"와 배분 결과":"가 실제로 어떨지")+"는 불확실합니다.";
    }
    const remaining=expanded?extensionsFor(counters,"P1-S").filter(c=>!newDelivered.has(c.id+"|counter")):[];
    if(remaining.length)add(n,[expandedClause(text,counters,["annual_counter_direction"],remaining,"counter")],[],"qualification");
    else add(n,[clause(text,counters,["annual_counter_direction"])],[],"qualification");
  };
  // Connected story composition: a proven P1-F chain provides the relationship
  // for the paragraph, not a rank. Render support and context as the other
  // perspective of that same group, with cost and counter in the activity beat.
  // Standalone/parallel groups stay on the independently scoped renderer below.
  const connectedStory=expanded&&p.groups.length===1&&p.groups[0].kind==="composite"&&role&&activity&&!peer&&!shareUs.length&&
    candidates.some(c=>c.kind==="P1-F")&&roleUs.length===1&&actUs.length===1&&
    candidates.filter(c=>c.kind==="P1-F").every(c=>c.unitIds.includes(roleUs[0].unitId)&&c.unitIds.includes(actUs[0].unitId));
  const parallelActivityStory=expanded&&!role&&!peer&&activity&&p.state==="parallel"&&candidates.some(c=>c.kind==="P2")&&
    candidates.every(c=>c.kind==="P2")&&new Set(actUs.map(u=>transitionWords(u.ms))).size===1;
  if(parallelActivityStory){
    const am=all(actUs),p2=extensionsFor(am,"P2"),creation=withCodes(am,["creation_completion_activity"]);
    const origin=withCodes(am,["support_and_drain_control_context","support_under_control_or_drain_context"]);
    const parts:Clause[]=[];
    if(origin.length)parts.push(clause(mixed?"본래 지원과 부담이 함께 있어, ":"본래 요구와 부담이 따르는 사주로, ",origin,conditions));
    const sc=pickScene(am,"activity"),context=sc.scenes.some(z=>z.context)?sc.text+" ":"";
    const t=transitionWords(am),time=t?t+" ":"";
    const allCreation=actUs.every(u=>has(u.ms,"creation_completion_activity"));
    parts.push(clause((origin.length?"올해는 ":year)+context+(allCreation?"서로 다른 활동에서 결과물을 만들고 작업을 다듬어 ":"서로 다른 활동에서 표현하고 다듬은 결과를 ")+time+"활용할 수 있고, ",am,["activity_to_resource_path","expression_improvement_activity",...transitions,...(allCreation?["creation_completion_activity" as const]:[])]));
    if(!allCreation&&creation.length)parts.push(clause("일부에서는 직접 만든 결과도 "+time+"활용할 수 있어요. ",creation,["creation_completion_activity"]));
    const allP2Creation=actUs.filter(u=>has(u.ms,"creation_completion_activity")).every(u=>p2.some(c=>c.unitIds.includes(u.unitId)));
    parts.push(expandedClause((allP2Creation?"그 만드는 방식은":"그중 일부 제작 방식은")+" 요구에 대응할 수도 있지만, ",[],[],p2,"function"));
    const restriction=p2.some(c=>c.counterPaths.some(q=>q.edges.some(edge=>edge.effect==="wealth"&&q.memberIds.at(-1)===c.directPaths.find(z=>z.memberIds.length===2)?.memberIds[0])));
    parts.push(expandedClause("결과가 요구를 뒷받침"+(restriction?"할 수 있고 지식도 제작을 제약할 수 있어요. ":"할 수도 있어요. "),[],[],p2,"counter"));
    parts.push(clause("각 활동에 시간과 수고가 들고 감당할 범위도 따릅니다.",am,["output_consumption","resource_commitment_and_capacity"]));
    add(1,parts,sc.scenes);
    sharing(2);
  }else if(connectedStory){
    const rm=all(roleUs),am=all(actUs),sf=extensionsFor(rm,"P1-S"),pf=extensionsFor(am,"P1-F"),p2=extensionsFor(am,"P2");
    const rs=pickScene(rm,"role"),as=pickScene(am,"activity");
    const origin=withCodes(p.meanings,["support_under_control_or_drain_context","support_and_drain_control_context"]);
    const parts:Clause[]=[];
    if(origin.length)parts.push(clause(mixed?(p2.length&&brief?"본래 도움과 부담이 함께 있어, ":"본래 지원과 부담이 함께 있어, "):"본래 요구와 부담이 있는 사주로, ",origin,conditions));
    const root=has(am,"rooted_support_with_activity_resource_path");
    if(root)parts.push(clause("본래 갖춘 기반 위에서 ",am,["rooted_support_with_activity_resource_path"]));
    const chosen=roleEstablished&&roleSelective?"배운 방법과 필요한 조언을 골라 ":roleEstablished?"배워 둔 방법을 ":p2.length&&brief?"조언을 골라 ":"필요한 조언이나 요령을 골라 ";
    const roleTime=transitionWords(rm),actTime=transitionWords(am);
    const situation=rs.scenes.some(s=>s.context)?(brief?compactRoleScene[rs.scenes[0].context!.scene]??rs.text:rs.text)+" ":"";
    const lead=origin.length||root?(situation&&brief?"":"올해는 "):year;
    parts.push(clause(lead+situation+chosen+(roleTime?(brief&&roleTime==="새롭게"?"새로 ":roleTime+" "):"")+(brief?"쓸 수 있지만, ":"활용할 수 있지만, "),rm,[...roleCodes,...knowledgeCodes,...transitions]));
    const limitedSupport=withCodes(rm,["support_with_control_direction"]);
    if(limitedSupport.length)parts.push(clause(brief&&p2.length?"도움도 제약받아요.":"도움에도 제약이 있어요.",limitedSupport,["support_with_control_direction"]));
    else parts.push({text:"그 작용의 결과는 미확정이에요.",ms:[]});
    add(1,parts,rs.scenes);
    const start:Clause[]=[];
    const work=creating?(has(am,"expression_improvement_activity")?"결과물을 만들고 작업을 다듬어":"만든 결과물을"):has(am,"expression_improvement_activity")?"생각을 표현하고 작업을 다듬어":"해온 일을";
    const activityContext=as.scenes.some(s=>s.context)?(brief?compactRoleScene[as.scenes[0].context!.scene]??as.text:as.text)+" ":"";
    start.push(clause(activityContext+work+" "+(actTime?actTime+" ":"")+"활용할 수 있고, ",am,["activity_to_resource_path",...activityFlavors,...transitions]));
    const roleLink=sf.length?(sf.every(c=>c.surface?.familyBackground.status==="hidden_known_to_annual_surface"||c.surface?.familyBackground.status==="absent_in_known_background_surface")?"올해는 그 결과에 따르는 기준과 책임도 운에 새로 나타나요. ":"그 결과에 따른 요구의 새로운 측면도 운에 나타나요. "):p2.length&&brief?"결과의 기준과 책임도 걸려요. ":"그 결과에 따르는 기준과 책임도 함께 걸려요. ";
    const relation=expandedClause(roleLink,[],[],pf,"function");
    if(sf.length)relation.extension=[...(relation.extension??[]),...extensionParts(roleLink,sf,"function")];
    start.push(relation);
    if(p2.length)start.push(expandedClause(brief?"만드는 방식은 요구에 대응할 수도 있지만, ":"직접 만드는 방식은 요구에 대응하는 데도 쓰일 수 있어요. ",[],[],p2,"function"));
    // Preserve direct counter vs counter-path: P1 tension is not a causal
    // assertion; P2 alternative and input restraint remain explicit.
    const resourceRestriction=p2.some(c=>c.counterPaths.some(q=>q.edges.some(edge=>edge.effect==="wealth"&&q.memberIds.at(-1)===c.directPaths.find(z=>z.memberIds.length===2)?.memberIds[0])));
    const opposition=p2.length?(brief?"활동과 요구가 부딪칠 수 있고 결과가 요구를 뒷받침"+(resourceRestriction?"할 수 있고 지식도 제작을 제약할 수 있어요. ":"할 수 있어요. "):"다만 활동과 요구가 부딪칠 수 있고, 결과가 요구를 뒷받침"+(resourceRestriction?"할 수 있고 지식도 제작을 제약할 수 있어요. ":"할 수도 있어요. ")):"활동과 요구가 부딪칠 수도 있어, ";
    const op=expandedClause(opposition,[],[],pf,"counter");
    if(p2.length)op.extension=[...(op.extension??[]),...extensionParts(opposition,p2,"counter")];
    if(sf.length)op.extension=[...(op.extension??[]),...extensionParts(opposition,sf,"counter")];
    start.push(op);
    start.push(clause(p2.length&&brief?"시간과 수고, 감당 범위도 따릅니다.":"시간과 수고가 들고 감당할 범위도 따릅니다.",am,["output_consumption","resource_commitment_and_capacity"]));
    add(2,start,as.scenes);
    sharing(2);
    const cs=withCodes(p.meanings,["annual_counter_direction"]);
    if(cs.length)add(2,[clause(share?(p2.length&&brief?"도움의 효과와 성과·배분은 불확실해요.":"도움의 효과와 성과·배분은 단정하기 어려워요."):"도움의 효과와 실제 성과는 단정하기 어려워요.",cs,["annual_counter_direction"])],[],"qualification");
  }else if(role){
    knowledgeSentence(roleUs,"role",1,true);
    background(1,"control");
    if(activity)activitySentence(2,false);
    if(peer)knowledgeSentence(peerUs,"peer",2,false);
    sharing(2);
  }else if(activity){
    // When there are two genuinely different activity transitions and no
    // other role, both belong to the output paragraph; split with full stops.
    activitySentence(1,true);background(1);sharing(2);
  }else if(peer){knowledgeSentence(peerUs,"peer",1,true);background(1);sharing(2);}
  else {sharing(1);background(1);}
  const closingSubjects=p.meanings.filter(m=>m.role==="annual_subject");
  const sparse=(role&&!activity&&!peer&&!share)||(!role&&activity&&!peer&&!share);
  if(sparse&&(!expanded||!candidates.length)){
    const axis=role?"learning_and_support":"activity_and_output";
    const relevant=p.scenes.find(s=>s.axis===axis&&p.meanings.some(m=>m.id===s.meaningId)&&!sceneKeys.has(s.context?.scene??s.genericScene));
    if(relevant){
      const text=role?
        roleEstablished&&roleSelective?"가령 배운 방법을 새롭게 적용하는 것과 필요한 자료를 다시 찾아 참고하는 것은 별개의 활용 방식이에요.":
        roleEstablished?"가령 이미 배워 둔 방법을 맡은 일에서 새롭게 적용해 보는 모습으로 이해할 수 있어요.":
        "가령 맡은 일을 처리할 때 필요한 자료나 설명을 골라 참고하는 모습으로 이해할 수 있어요.":
        "예를 들어 의견을 정리하거나 기존 작업물을 수정한 결과를 활용하는 모습으로 생각해 볼 수 있어요.";
      explain(2,text,closingSubjects,relevant.context?[]:[relevant]);
    }else{
      // An already mentioned scene can be explained further without claiming
      // another scene or repeating the cost clause just to reach the length.
      const existing=p.scenes.find(s=>s.axis===axis&&p.meanings.some(m=>m.id===s.meaningId));
      if(existing){
        const text=role?(roleEstablished&&roleSelective?"예를 들어 배운 방법을 새로 적용할 때와 필요한 자료를 다시 참고할 때가 구분됩니다.":"가령 맡은 일을 처리할 때 필요한 자료나 설명을 참고하는 식이에요."):
          "예를 들어 의견을 정리하거나 작업물을 수정한 결과를 활용하는 경우를 생각해 볼 수 있어요.";
        explain(2,text,closingSubjects);
      }
    }
  }
  if(!connectedStory)closing(2);
  // If a new surface candidate has no legacy support-control clause, it still
  // needs its uncertainty delivered; never silently drop the required qualifier.
  if(expanded&&!connectedStory)for(const g of p.groups){
    const pending=candidates.filter(c=>c.groupId===g.groupId&&c.kind==="P1-S"&&!newDelivered.has(c.id+"|counter"));
    if(pending.length)add(2,[expandedClause("새 역할의 참여가 실제 책임 증가를 뜻하는 것은 아니에요.",[],[],pending,"counter")],[],"qualification");
  }
  // The synthesis clause refers to the same already expressed subjects.
  // Qualification trace only owns the counter IDs; title and summary refs are
  // contextual references, not duplicated annual evidence.
  const byExpr=new Map(p.expressions.map(e=>[e.id,e])),ownerSet=new Set<string>();
  function trace(text:string,paragraph:0|1|2,role:CopyTrace["role"],ms:MeaningBinding[],scenes:ScenePermission[],summaryMs:MeaningBinding[]=[],clauses?:{text:string;ms:MeaningBinding[]}[]):CopyTrace{
    const deliveryMeaningIds=role==="annual_flow"||role==="qualification"?uniq(ms.map(m=>m.id)):[];
    ms=uniq([...ms,...summaryMs]);
    const ids=uniq(ms.map(m=>m.id)),refs=ms.flatMap(m=>m.provenance);
    const es=p.expressions.filter(e=>e.bindingIds.some(id=>ids.includes(id)));
    const deliveredExpressions=es.filter(e=>e.bindingIds.some(id=>deliveryMeaningIds.includes(id)));
    const owns=paragraph!==0&&(role==="qualification"||role==="annual_flow");
    const take=(xs:string[])=>xs.filter(x=>{if(!owns||ownerSet.has(x))return false;ownerSet.add(x);return true;});
    return {text,paragraph,role,deliveryMeaningIds,...(clauses?{previewClauses:clauses.filter(c=>c.ms.length).map(c=>({text:c.text,meaningIds:c.ms.map(m=>m.id),codes:uniq(c.ms.map(m=>m.code))}))}:{}),expressionIds:es.map(e=>e.id),meaningIds:ids,claimIds:uniq(ms.flatMap(m=>m.claimIds)),
      groupIds:uniq(ms.map(m=>m.groupId)),unitIds:uniq(ms.map(m=>m.unitId)),directPathIds:uniq(ms.flatMap(m=>m.directPathIds)),
      directFactIds:uniq(refs.flatMap(x=>x.originalClaimFactIds)),
      backgroundFactIds:uniq(refs.flatMap(x=>[...(x.j01Evidence?.conditionFactIds??[]),...x.annualInteractions.flatMap(a=>a.backgroundPathIds.flatMap(id=>p.pathLedger.find(l=>l.id===id)?.path.factIds??[]))])),
      relatedMatchFactIds:uniq(refs.flatMap(x=>x.j01Evidence?.relatedMatchFactIds??[])),
      counterFactIds:uniq(refs.flatMap(x=>[...(x.j01Evidence?.counterPaths.flatMap(c=>c.factIds)??[]),...x.annualInteractions.flatMap(a=>a.counterPathIds.flatMap(id=>p.pathLedger.find(l=>l.id===id)?.path.factIds??[]))])),
      originIds:uniq(refs.flatMap(x=>x.originalClaimOriginIds)),
      evidenceMentionOwnerOriginIds:take(uniq(deliveredExpressions.flatMap(e=>e.evidenceMentionOriginIds))),
      contextMentionOwnerOriginIds:take(uniq(deliveredExpressions.flatMap(e=>e.contextMentionOriginIds))),
      directConnectionIds:uniq(p.connections.flatMap(c=>c.bindings.filter(b=>b.unitIds.every(id=>ms.some(m=>m.unitId===id))).map(b=>b.connectionId))),scenes};
  }
  r.title=title;
  r.traces=[trace(title,0,"title_summary",closingSubjects,[])];
  for(const [index,drafts] of paragraphs.entries())for(const d of drafts){const t=trace(d.text,index===0?1:2,d.role,d.ms,d.scenes,d.summaryMs,d.clauses);if(d.annualRoleClauses?.length)t.annualRoleClauses=d.annualRoleClauses;r.traces.push(t);}
  r.paragraphs=paragraphs.map(ds=>ds.map(d=>d.text).join(" "));
  r.body=r.paragraphs.join("\n\n");
  r.characters={title:size(r.title),body:size(r.body)};
  r.appliedScenes=r.traces.flatMap(t=>t.scenes);
  r.omittedScenes=p.scenes.filter(s=>!r.appliedScenes.some(x=>x.meaningId===s.meaningId)).map(scene=>({scene,reason:!scene.context?"no_contextual_scene":sceneAxes.has(scene.axis)||sceneKeys.has(scene.context.scene)?"duplicate_axis_or_scene":"publication_budget"}));
  r.previewScope=makePreviewScope(p,r.traces);
  r.unexpressedMeaningIds=r.previewScope.deliveries.filter(d=>d.disposition==="missing").map(d=>d.meaningId);
  const delivery=r.traces.filter(t=>t.role==="annual_flow"||t.role==="qualification");
  r.integrated=delivery.filter(t=>(t.deliveryMeaningIds??t.meaningIds).length>1).map(t=>({expressionIds:t.expressionIds,meaningIds:t.deliveryMeaningIds??t.meaningIds,scope:"shared_wording_only"}));
  for(const g of p.groups)for(const u of g.units)for(const pair of u.perspectives.samePathPairs){
    const t=delivery.find(t=>(t.deliveryMeaningIds??[]).includes(pair.opportunityMeaningId)&&(t.deliveryMeaningIds??[]).includes(pair.burdenMeaningId));
    if(t)r.integrated.push({expressionIds:t.expressionIds.filter(id=>byExpr.get(id)?.bindingIds.some(b=>b===pair.opportunityMeaningId||b===pair.burdenMeaningId)),meaningIds:[pair.opportunityMeaningId,pair.burdenMeaningId],scope:"same_path_perspectives"});
  }
  const req=(ok:unknown,code:string)=>{if(!ok)r.validation.errors.push(code);};
  req(!unsupported.length,"unsupported_preview_unit");
  r.validation.errors.push(...validatePreviewClauses(p,r.traces));
  req(r.characters.title>=policy.headline[0]&&r.characters.title<=policy.headline[1],"headline_length");
  req(r.characters.body>=policy.body[0]&&r.characters.body<=policy.body[1],"body_length");
  req(r.paragraphs.length===policy.paragraphs&&r.paragraphs.every(x=>x.length>0),"paragraph_count");
  req(!r.unexpressedMeaningIds.length,"mandatory_meaning_coverage");
  req(p.titleIntent!.groups.every(g=>g.subjectMeaningIds.every(id=>r.traces[0].meaningIds.includes(id))),"title_body_scope");
  req(uniq(r.appliedScenes.map(s=>s.context?.scene??s.genericScene)).length===r.appliedScenes.length,"duplicate_scene");
  r.validation.errors.push(...validatePreviewScope(p,r.traces,r.previewScope));
  r.validation.voiceIssues=[...validateFortuneVoice(title,{contentKind:"yearly_section"}),...validateFortuneVoice(r.body,{contentKind:"yearly_section",checkParagraphTone:true,checkAbstractLanguage:true})];
  r.validation.errors=uniq(r.validation.errors);
  r.reasons=[...r.validation.errors,...r.validation.voiceIssues.map(x=>x.code)];
  r.status=r.reasons.length?"needs_review":"generated";
  return r;
}

/** Clause coverage is separate from scope reference coverage. This verifies
 * each delivered ID is owned by an authored substring with the correct code.
 * Human review remains mandatory for whether the Korean wording is adequate. */
export function validatePreviewClauses(p:NarrativePlan,traces:CopyTrace[]):string[]{
  const errors:string[]=[];
  const req=(ok:unknown,code:string)=>{if(!ok)errors.push(code);};
  for(const t of traces){
    const ids=t.deliveryMeaningIds??[], parts=t.previewClauses??[];
    if(!ids.length){req(!parts.length,"clause_owner_without_delivery");continue;}
    const delivered=parts.flatMap(c=>c.meaningIds);
    req(delivered.length===ids.length&&uniq(delivered).length===delivered.length&&ids.every(id=>delivered.includes(id)),"preview_clause_delivery");
    for(const c of parts){
      const ms=p.meanings.filter(m=>c.meaningIds.includes(m.id));
      req(c.text.trim().length>0&&t.text.includes(c.text),"preview_clause_text");
      req(ms.length===c.meaningIds.length&&c.codes.length===uniq(ms.map(m=>m.code)).length&&ms.every(m=>c.codes.includes(m.code)),"preview_clause_codes");
    }
  }
  return uniq(errors);
}

export function generatePreviewCopy(p:NarrativePlan,checkPlan:(p:NarrativePlan)=>string[]):PreviewCopyResult{
  let errors:string[];
  try{errors=checkPlan(p);}catch{errors=["malformed_plan"];}
  if(errors.length){
    // Same fail-closed contract as the full-scope reference, no generic prose.
    const result:PreviewCopyResult={
      version:"UNLOG_COPY_RESULT_V1",source:{narrativeVersion:p.version,semanticVersion:p.source.semanticVersion,year:p.source.year,state:p.state,ranking:p.source.ranking},
      status:"invalid_plan",wordingDetail:"standard",title:null,body:null,paragraphs:[],characters:{title:0,body:0},traces:[],appliedScenes:[],omittedScenes:[],integrated:[],
      omissions:p.omissions,excluded:p.excluded,unexpressedMeaningIds:p.meanings.map(m=>m.id),allowedClaimIds:p.allowedClaimIds,prohibitedClaims:p.prohibitedClaims,limitations:p.limitations,unresolved:p.unresolved,
      validation:{readingVersion:UNLOG_READING_POLICY.version,voiceAuthority:UNLOG_READING_POLICY.voiceAuthority,errors,voiceIssues:[],qualitativeReview:"required_not_certified"},reasons:errors,
      previewScope:makePreviewScope(p,[])
    };return result;
  }
  const options:PreviewCopyResult[]=[];
  const valid:PreviewCopyResult[]=[];
  for(const [style,scenes] of [["standard",true],["concise",true],["explained",true],["concise",false],["explained",false]] as const){
    const r=render(p,style,scenes);if(r.status==="limited"||r.status==="blocked")return r;
    if(r.status==="generated")valid.push(r);else options.push(r);
  }
  if(valid.length){const contextCount=(r:PreviewCopyResult)=>r.appliedScenes.filter(s=>s.context).length;return valid.sort((a,b)=>contextCount(b)-contextCount(a)||b.appliedScenes.length-a.appliedScenes.length)[0];}
  const distance=(r:PreviewCopyResult)=>Math.max(0,180-r.characters.body,r.characters.body-250);
  return options.sort((a,b)=>a.validation.errors.filter(x=>x!=="body_length").length-b.validation.errors.filter(x=>x!=="body_length").length||a.validation.voiceIssues.length-b.validation.voiceIssues.length||distance(a)-distance(b))[0];
}


