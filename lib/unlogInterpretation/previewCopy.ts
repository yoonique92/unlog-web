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
type Draft={text:string;ms:MeaningBinding[];role:CopyTrace["role"];scenes:ScenePermission[];summaryMs?:MeaningBinding[]};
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
  study_and_assignments:{role:"공부나 과제를 할 때",activity:"과제나 공부에서",peer:"자기 공부나 과제를 해나갈 때",share:"함께 쓰는 자료나 준비물"},
  preparation_and_learning:{role:"준비하거나 공부할 때",activity:"준비 과정에서",peer:"자신의 준비를 이어갈 때",share:"함께 쓰는 준비물"},
  current_work_and_responsibilities:{role:"맡은 업무를 처리할 때",activity:"업무에서",peer:"자신이 맡은 일을 해나갈 때",share:"함께 쓰는 업무 자료나 물품"},
  current_work_and_preparation:{role:"일이나 준비를 할 때",activity:"일이나 준비 과정에서",peer:"스스로 일과 준비를 이어갈 때",share:"함께 쓰는 준비물"},
  projects_and_existing_work:{role:"프로젝트나 기존 일을 맡을 때",activity:"프로젝트나 기존 일에서",peer:"자신의 프로젝트를 해나갈 때",share:"함께 쓰는 작업 자료나 물품"},
  household_tasks_and_resources:{role:"집안일을 맡아 할 때",activity:"집안일에서",peer:"자신이 맡은 집안일을 해나갈 때",share:"함께 쓰는 생활 물품"},
  daily_activities_and_existing_commitments:{role:"일상이나 기존 약속을 챙길 때",activity:"일상에서",peer:"자신의 일을 이어갈 때",share:"함께 쓰는 물품"},
  shared_plans_or_resources:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"함께하는 계획이나 쓸 몫"},
  existing_joint_preparations_or_resources:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"공동 준비에 필요한 것"},
  shared_household_resources_or_plans:{role:"맡은 일을 해나갈 때",activity:"일을 해나가며",peer:"자기 일을 해나갈 때",share:"함께 쓰는 생활비나 공동 준비물"},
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
  const share=p.meanings.some(m=>m.code==="shared_resource_allocation");
    const creating=has(p.meanings,"creation_completion_activity");
  const established=has(p.meanings,"established_knowledge_support"),selective=has(p.meanings,"selective_knowledge_support");
  const brief=style==="concise", expanded=style==="explained";
  const emitted=new Set<string>(), sceneKeys=new Set<string>(),sceneAxes=new Set<string>();
  const paragraphs:[Draft[],Draft[]]=[[],[]];
  const add=(n:1|2,text:string,ms:MeaningBinding[],scene:ScenePermission[]=[],role:CopyTrace["role"]="annual_flow",summaryMs?:MeaningBinding[])=>{
    const selected=ms.filter(m=>!emitted.has(m.id)&&!mayDefer(m,p));
    for(const m of selected)emitted.add(m.id);
    if(selected.length)paragraphs[n-1].push({text,ms:selected,role,scenes:scene,summaryMs});
  };
  const pickScene=(ms:MeaningBinding[],family:Family)=>{
    const axes=family==="role"?["requirements","learning_and_support"]:family==="activity"?["activity_and_output"]:family==="peer"?["independent_activity_with_support"]:["shared_allocation"];
    const s=withScenes?p.scenes.find(s=>ms.some(m=>m.id===s.meaningId)&&axes.includes(s.axis)&&s.context&&!sceneAxes.has(s.axis)&&!sceneKeys.has(s.context.scene)):undefined;
    if(s?.context){sceneKeys.add(s.context.scene);sceneAxes.add(s.axis);return {text:contextPhrases[s.context.scene][family],scenes:[s]};}
    return {text:generic[family],scenes:[] as ScenePermission[]};
  };
  // All subject families participate in the headline; no priority by count or score.
  let title:string;
  if(role&&activity) title=creating?"필요한 도움을 쓰며 완성하는 일의 쓰임과 부담이 드러나는 해":established&&!selective?
    (share?"익혀 온 지식의 새 쓰임과 함께하는 일의 배분이 드러나는 해":"익혀 온 지식을 쓰고 해온 일의 쓰임과 부담을 함께 만나는 해"):
    (share?"맡은 일에 도움을 쓰며 해온 일의 쓰임과 나눌 몫이 드러나는 해":"맡은 일을 감당할 도움과 해온 일의 쓰임이 함께 드러나는 해");
  else if(role&&peer)title=share?"맡은 일과 자기 일에 지식을 쓰고 나눌 몫도 드러나는 해":
    established&&!selective?"익힌 지식이 맡은 일과 스스로 해나갈 일에 쓰일 여지가 있는 해":"맡은 일에 쓸 도움과 스스로 해나갈 일의 기반이 드러나는 해";
  else if(activity)title=share?(creating?"만들고 다듬은 결과의 쓰임과 나눌 몫이 함께 드러나는 해":"해온 일의 결과를 활용할 여지와 함께 나눌 몫이 드러나는 해"):
    creating?"만들어 완성하는 일의 쓰임과 감당할 부담이 함께 드러나는 해":"해온 일의 결과를 활용할 여지와 감당할 부담이 함께 있는 해";
  else if(role)title=established&&selective?"익힌 지식과 필요한 도움을 각각 맡은 일에 활용할 여지가 있는 해":
    established?"익혀 온 지식이 맡은 일을 감당하는 데 쓰일 여지가 있는 해":"부담이 따르는 일에 필요한 도움을 골라 활용할 여지가 있는 해";
  else if(peer)title=share?"자기 일을 이어갈 도움과 함께 나눌 몫이 드러날 수 있는 해":"도움을 활용하며 자기 일을 해나갈 기반이 드러날 수 있는 해";
  else title="함께 쓰는 것의 배분과 각자의 몫을 살필 여지가 드러나는 해";
  const year=p.source.year+"년에는 ";
  const knowledge=(ms:MeaningBinding[])=>{
    const t=timeModifier(ms);
    return has(ms,"selective_knowledge_support")&&has(ms,"established_knowledge_support")?"익힌 지식을 "+t+"활용하거나 필요한 도움을 골라 "+t+"쓸":
      has(ms,"established_knowledge_support")?"익힌 지식을 "+t+"쓸":
      has(ms,"selective_knowledge_support")?"필요한 지식이나 도움을 골라 "+t+"쓸":"지식이나 도움을 "+t+"활용할";
  };
  const knowledgeSentence=(us:Unit[],family:"role"|"peer",n:1|2,first:boolean)=>{
    if(!us.length)return;
    const ms=all(us),scene=pickScene(ms,family);
    const clusters=new Map<string,Unit[]>();
    for(const u of us){const key=knowledge(u.ms);clusters.set(key,[...(clusters.get(key)??[]),u]);}
    const pieces=[...clusters.values()].map(cluster=>knowledge(all(cluster)));
    const prefix=(first?year:family==="peer"?(p.state==="parallel"?"한편 ":"이와 함께 "):"또 ")+scene.text+" ";
    const multiple=pieces.length>1;
    let text=prefix+(multiple?pieces.join(" 여지와 "):pieces[0])+" 여지가 "+(multiple?"각각 ":"")+"보여요.";
    if(family==="role"&&selective&&!established&&!multiple&&!brief&&withScenes&&!scene.scenes.length&&activity){
      const illustrative=p.scenes.find(s=>!s.context&&s.axis==="learning_and_support"&&ms.some(m=>m.id===s.meaningId));
      if(illustrative&&!sceneAxes.has(illustrative.axis)){
        sceneAxes.add(illustrative.axis);sceneKeys.add(illustrative.genericScene);scene.scenes.push(illustrative);
        text=year+"맡은 일을 할 때 자료나 설명을 참고하듯, "+pieces[0]+" 여지가 보여요.";
      }
    }
    if(family==="peer")text=prefix+(multiple?pieces.join(" 여지와 "):pieces[0])+" 여지가 있어, 스스로 해나갈 기반도 드러날 수 있어요.";
    if(family==="peer"&&brief)text=prefix+(multiple?pieces.join(" 여지와 "):pieces[0])+" 여지가 있어요.";
    add(n,text,withCodes(ms,[...roleCodes,"support_and_peer_basis",...knowledgeCodes,...transitions]),scene.scenes);
  };
  const allCond=withCodes(p.meanings,conditions).filter(m=>m.code!=="rooted_support_with_activity_resource_path");
  const background=(n:1|2)=>{
    if(!allCond.length)return;
    const drain=has(allCond,"support_under_control_or_drain_context"),mixed=has(allCond,"support_and_drain_control_context"),control=has(allCond,"support_with_control_direction");
    const scopes=uniq(allCond.map(m=>units.find(u=>u.groupId===m.groupId&&u.unitId===m.unitId)?.family));
    let text:string;
    if(mixed)text=brief?"도움을 받는 면과 일을 감당하는 부담이 함께 있는 사주라 도움에도 한계가 있습니다.":"원래 도움을 받는 면과 일을 감당하며 부담을 지는 면이 함께 있는 사주라 도움에도 한계가 있을 수 있습니다.";
    else if(drain)text=brief?"본래 부담이나 제약이 있는 사주라 도움에도 한계가 있습니다.":"본래 일을 감당하며 부담이나 제약을 받는 면이 있는 사주라 도움의 범위에도 한계가 있을 수 있습니다.";
    else text=brief?"다만 도움에도 한계가 있습니다.":"다만 도움을 활용할 수 있는 범위에는 한계가 있습니다.";
    // Avoid treating a condition on one unit as a new causal link across all.
    if(scopes.length===1&&scopes[0]==="activity"&&!role&&!peer&& !control) text=mixed?"본래 도움을 받는 면과 일을 하며 부담을 지는 면이 함께 있는 사주입니다.":"원래 일을 감당하며 부담이나 제약을 받는 면이 있는 사주입니다.";
    add(n,text,allCond,[],"qualification");
  };
  const activityPhrase=(ms:MeaningBinding[])=>has(ms,"creation_completion_activity")&&has(ms,"expression_improvement_activity")?"만들어 완성하거나 생각을 표현하고 다듬은 결과를":
    has(ms,"creation_completion_activity")?"만들어 완성한 결과를":has(ms,"expression_improvement_activity")?"생각을 표현하거나 기존 작업을 다듬은 결과를":"해온 일의 결과를";
  const activitySentence=(n:1|2,first:boolean)=>{
    if(!actUs.length)return;
    const ms=all(actUs),scene=pickScene(ms,"activity");
    let illustration=false;
    if(withScenes&&!scene.scenes.length&&creating){
      const source=actUs.find(u=>has(u.ms,"creation_completion_activity"));
      const permitted=p.scenes.find(s=>!s.context&&s.axis==="activity_and_output"&&source?.ms.some(m=>m.id===s.meaningId));
      if(permitted&&!sceneAxes.has(permitted.axis)){sceneAxes.add(permitted.axis);sceneKeys.add(permitted.genericScene);scene.scenes.push(permitted);illustration=true;}
    }
    const phrase=(m:MeaningBinding[])=>illustration&&has(m,"creation_completion_activity")?
      (has(m,"expression_improvement_activity")?"자료를 만들어 완성하거나 생각을 표현하고 작업물을 다듬은 결과를":"직접 만든 자료를 완성한 결과를"):
      activityPhrase(m);
    // Preserve distinct new and recurring paths. Different activities with
    // the same time tag share wording, not a causal judgment.
    const clusters=new Map<string,Unit[]>();
    for(const u of actUs){const key=timeModifier(u.ms);clusters.set(key,[...(clusters.get(key)??[]),u]);}
    const pieces=[...clusters.values()].map(cluster=>{
      const m=all(cluster);
      return phrase(m)+" "+timeModifier(m)+"활용할 여지";
    });
    const rooted=has(ms,"rooted_support_with_activity_resource_path");
    const prefix=(first?year:illustration?"":p.state==="parallel"?"한편 ":"이와 함께 ")+(illustration?"가령 ":"")+(rooted?"본래 갖춘 기반으로 ":"")+(scene.scenes.some(s=>s.context)?scene.text+" ":"");
    const distinctFlavors=uniq([...clusters.values()].map(cluster=>phrase(all(cluster))));
    let text=pieces.length===1?prefix+pieces[0]+"가 "+(new Set(actUs.map(u=>u.groupId)).size>1?"여러 갈래에서 보이지만, ":"있지만, "):
      distinctFlavors.length===1?prefix+distinctFlavors[0]+" 새롭게 활용할 여지와 다시 활용할 여지가 각각 있지만, ":
      prefix+pieces.join("가 있고, 별도로 ")+"도 있지만 각각 ";
    text+=(brief?"시간과 노력, 감당할 형편도 따르지요.":"그 일에 들일 시간과 노력, 감당할 형편도 따르지요.");
    add(n,text,withCodes(ms,[...activityCodes,...activityFlavors,...transitions,"rooted_support_with_activity_resource_path"]),scene.scenes);
  };
  const sharing=(n:1|2)=>{
    const ms=withCodes(p.meanings,shareCodes),subjects=ms.filter(m=>m.code==="shared_resource_allocation");
    const views=ms.filter(m=>m.code==="shared_resource_allocation_perspective");
    const own=ms.filter(m=>m.code==="similar_role_independent_share");
    if(!ms.length)return;
    const subjectUs=units.filter(u=>subjects.some(m=>m.groupId===u.groupId&&m.unitId===u.unitId));
    const scenes=pickScene(ms,"share");
    if(withScenes&&!scenes.scenes.length&&subjects.length&&!creating){
      const illustration=p.scenes.find(s=>s.axis==="shared_allocation"&&!s.context&&subjects.some(m=>m.id===s.meaningId));
      if(illustration&&!sceneAxes.has(illustration.axis)){
        sceneAxes.add(illustration.axis);sceneKeys.add(illustration.genericScene);
        scenes.scenes.push(illustration);scenes.text="가령 공동 작업의 준비물처럼 함께 쓰는 것";
      }
    }
    const subjectTransitions=all(subjectUs);
    const separate=shareUs.length>0||new Set(subjectUs.map(u=>u.groupId)).size>1;
    const peerView=views.some(m=>peerUs.some(u=>u.groupId===m.groupId&&u.unitId===m.unitId));
    const clauses:string[]=[];
    if(subjects.length)clauses.push((separate?"한편 ":"")+scenes.text+"을 "+timeModifier(subjectTransitions)+"나누고 조율할 여지도");
    let text:string;
    if(subjects.length&&peerView)text=clauses[0]+" 있고, 자신의 일에도 함께 쓰는 몫이 걸려요.";
    else if(subjects.length)text=clauses[0]+" 보여요.";
    else if(peerView)text="자기 일에도 함께 쓰는 몫을 조율할 여지가 있어요.";
    else text="함께 쓰는 몫을 조율할 여지도 보여요.";
    if(own.length){
      if(subjects.length&&peerView)text=brief?scenes.text+"을 "+timeModifier(subjectTransitions)+"나누고 자기 일에서도 조율할 여지가 있으며, 비슷한 역할이라도 각자의 몫은 남을 수 있지요.":clauses[0]+" 있고, 자신의 일에도 함께 쓰는 몫이 걸리지만 비슷한 역할이라도 각자의 몫은 남을 수 있지요.";
      else if(subjects.length)text=clauses[0]+" 있지만 비슷한 역할이라도 각자의 몫은 남을 수 있어요.";
      else text="함께 쓰는 몫도 조율할 여지가 있고, 비슷한 역할이라도 각자의 몫은 남을 수 있어요.";
    }
    const shareTransition=withCodes(all(shareUs),transitions);
    add(n,text,[...ms,...shareTransition],scenes.scenes);
  };
  // Two-paragraph arrangement follows the source families. No unit becomes
  // "primary" merely because it is narrated first.
  if(role){
    knowledgeSentence(roleUs,"role",1,true);
    background(1);
    if(activity)activitySentence(2,false);
    if(peer)knowledgeSentence(peerUs,"peer",2,false);
    sharing(2);
  }else if(activity){
    activitySentence(1,true);background(1);
    if(peer)knowledgeSentence(peerUs,"peer",2,false);
    sharing(2);
  }else if(peer){
    knowledgeSentence(peerUs,"peer",1,true);background(1);sharing(2);
  }else{
    sharing(1);background(1);
  }

  // A richer authored explanation for sparse cases, grounded in the same
  // actual subject and illustration permission. Never pad with generic advice.
  const closingSubjects=p.meanings.filter(m=>m.role==="annual_subject");
  const sparse=(role&&!activity&&!peer&&!share)||(!role&&activity&&!peer&&!share);
  if(sparse){
    const sceneFamily=role?"role":"activity";
    const relevant=p.scenes.find(s=>closingSubjects.some(m=>m.id===s.meaningId)&&s.axis===(role?"learning_and_support":"activity_and_output"));
    if(relevant&&(expanded||paragraphs[0].map(d=>d.text).join(" ").length<150)){
      let text=role?
        "가령 맡은 일에서 이미 배운 내용을 참고하거나 필요한 설명과 도움을 활용하는 모습으로 볼 수 있어요.":
        "가령 "+(creating?"직접 만든 것을 마무리하거나 기존 작업물을 다듬어":"의견을 정리하거나 기존 작업물을 수정해")+" 그 결과를 활용해 보는 모습으로 이해할 수 있어요.";
      if(role&&selective&&!established)text="가령 일을 할 때 필요한 자료나 설명을 골라 참고하는 모습으로 볼 수 있어요.";
      if(role&&relevant.context&&withScenes){
        const phrase=contextPhrases[relevant.context.scene]?.role;
        if(phrase)text="가령 "+phrase+" "+(selective&&!established?"필요한 자료나 설명을 골라 참고하는":"배워 둔 방법이나 설명을 참고하는")+" 모습으로 볼 수 있어요.";
      }
      paragraphs[1].push({text,ms:closingSubjects.filter(m=>role?roleCodes.includes(m.code):activityCodes.includes(m.code)),role:"synthesis",scenes:relevant.context?[]:[relevant]});
    }
  }
  const counters=p.meanings.filter(m=>m.code==="annual_counter_direction");
  const summary=role&&activity?(share?(creating?"만든 결과의 쓰임과 나눌 몫도 함께 드러나는 해":established&&!selective?"지식의 쓰임과 나눌 몫이 함께 드러나는 해":"도움과 작업의 쓰임, 나눌 몫이 함께 드러나는 해"):"도움의 쓰임과 일의 부담이 함께 드러나는 해"):
    role&&peer?(share?"맡은 일과 자기 일, 나눌 몫이 함께 드러나는 해":"맡은 일과 자기 일을 해나갈 도움의 쓰임이 드러나는 해"):
    activity?(share?"일의 쓰임과 부담, 나눌 몫이 각각 드러나는 해":"해온 일의 쓰임과 그에 따르는 부담이 드러나는 해"):
    role?"맡은 일을 감당할 도움의 쓰임이 드러나는 해":
    peer?"도움과 자신이 해나갈 일의 기반이 드러나는 해":"함께 쓸 몫의 배분이 드러나는 해";
  if(counters.length){
    const scoped=counters.length<units.length?"일부 일에는 제약도 있어 ":"";
    const limit=role&&!activity&&!peer?"도움이 부담을 덜어 준다고 장담하기는 어렵지만, ":activity&&!role?(brief?"수고가 결과로 이어진다고 장담하긴 어렵지만, ":"수고가 그대로 결과로 이어진다고 단정하긴 어렵지만, "):brief?"결과를 장담할 순 없지만, ":"실제 결과를 장담할 수는 없지만, ";
    add(2,scoped+limit+summary+"예요.",counters,[],"qualification",closingSubjects);
  }else paragraphs[1].push({text:"올해는 "+summary+"예요.",ms:closingSubjects,role:"synthesis",scenes:[]});
  // The synthesis clause refers to the same already expressed subjects.
  // Qualification trace only owns the counter IDs; title and summary refs are
  // contextual references, not duplicated annual evidence.
  const byExpr=new Map(p.expressions.map(e=>[e.id,e])),ownerSet=new Set<string>();
  function trace(text:string,paragraph:0|1|2,role:CopyTrace["role"],ms:MeaningBinding[],scenes:ScenePermission[],summaryMs:MeaningBinding[]=[]):CopyTrace{
    const deliveryMeaningIds=role==="annual_flow"||role==="qualification"?uniq(ms.map(m=>m.id)):[];
    ms=uniq([...ms,...summaryMs]);
    const ids=uniq(ms.map(m=>m.id)),refs=ms.flatMap(m=>m.provenance);
    const es=p.expressions.filter(e=>e.bindingIds.some(id=>ids.includes(id)));
    const deliveredExpressions=es.filter(e=>e.bindingIds.some(id=>deliveryMeaningIds.includes(id)));
    const owns=paragraph!==0&&(role==="qualification"||role==="annual_flow");
    const take=(xs:string[])=>xs.filter(x=>{if(!owns||ownerSet.has(x))return false;ownerSet.add(x);return true;});
    return {text,paragraph,role,deliveryMeaningIds,expressionIds:es.map(e=>e.id),meaningIds:ids,claimIds:uniq(ms.flatMap(m=>m.claimIds)),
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
  for(const [index,drafts] of paragraphs.entries())for(const d of drafts)r.traces.push(trace(d.text,index===0?1:2,d.role,d.ms,d.scenes,d.summaryMs));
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
  for(const [style,scenes] of [["standard",true],["concise",true],["explained",true],["concise",false],["explained",false]] as const){
    const r=render(p,style,scenes);if(r.status!=="needs_review")return r;
    options.push(r);
  }
  const distance=(r:PreviewCopyResult)=>Math.max(0,180-r.characters.body,r.characters.body-250);
  return options.sort((a,b)=>a.validation.errors.filter(x=>x!=="body_length").length-b.validation.errors.filter(x=>x!=="body_length").length||a.validation.voiceIssues.length-b.validation.voiceIssues.length||distance(a)-distance(b))[0];
}
