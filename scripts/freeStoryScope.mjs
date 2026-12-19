// Research-only projection of the existing free preview. Do not mutate the original plan.
// The audit ledger stays local. Only public groups may reach the writer.
import assert from 'node:assert/strict'
const details=new Set(['shared_resource_allocation_perspective','shared_resource_allocation','similar_role_independent_share'])
export function freeStoryScope({plan,copy,targetYear}){
 if(copy.status!=='generated') return null
 assert(Number.isInteger(targetYear))
 const ledger=[],groups=[]
 const deliveries=copy.previewScope.deliveries
 for(const [index,g] of plan.groups.entries()){
  const group=index+1,units=[],features=[]
  const extension=plan.annualRolePreview.candidates.filter(c=>c.groupId===g.groupId)
  for(const [i,u] of g.units.entries()){
   const rows=deliveries.filter(d=>d.groupId===g.groupId&&d.unitId===u.unitId)
   const codes=[], refs=[]
   // A production/revision activity has a separate, public meaning outside allocation.
   // Never defer an independent allocation unit or its counter-direction.
   const optional=rows.some(d=>d.code==='activity_to_resource_path'&&d.disposition!=='deferred')
   for(const d of rows){
    assert(['direct','compressed','deferred'].includes(d.disposition))
    const reason=d.disposition==='deferred'?'previous_detail':
     optional&&details.has(d.code)?'allocation_detail':'free'
    const ref='m'+(ledger.length+1)
    ledger.push({ref,group,unit:i+1,meaningId:d.meaningId,claimIds:d.claimIds,pathIds:d.directPathIds,code:d.code,reason})
    if(reason==='free'){codes.push(d.code);refs.push(ref)}
   }
   assert(codes.length&&!codes.includes('daeun_mediated'))
   units.push({unit:i+1,codes,refs,topic:u.unitId.split('|')[0]})
  }
  for(const c of extension){
   const linked=c.unitIds.map(id=>g.units.findIndex(u=>u.unitId===id)+1)
   assert(linked.length&&linked.every(Boolean)&&['P1-F','P1-S','P2'].includes(c.kind))
   const ref='m'+(ledger.length+1)
   ledger.push({ref,group,linked,meaningId:c.id,code:c.kind,reason:'free',counterPaths:c.counterPaths,limitations:c.limitations})
   features.push({ref,kind:c.kind,linked,surface:c.surface?.familyBackground?.status,subtype:c.surface?.subtypeBackground?.status})
  }
  groups.push({group,units,features})
 }
 assert.deepEqual(ledger.map(x=>x.meaningId).sort(),[...deliveries.map(x=>x.meaningId),...plan.annualRolePreview.candidates.map(c=>c.id)].sort())
 return {version:'UNLOG_FREE_STORY_PILOT_V2',year:targetYear,groups,ledger}
}
export function storyBrief(scope){
 if(!scope)return null
 const links={}, parts=[]
 for(const g of scope.groups){
  const phrases={}
  function add(text,refs){
   const key=phrases[text]??='의미'+(Object.keys(links).length+1)
   ;(links[key]??=[]).push(...refs)
  }
  for(const u of g.units){
   const test=k=>u.codes.includes(k)
   const fresh=test('annual_connection_added')
   assert(fresh!==test('existing_structure_reconnected'))
   const action=test('activity_to_resource_path')
   const own=u.topic==='support_and_self_direction'
   const lines=[]
   if(test('support_under_control_or_drain_context'))lines.push('평소에도 맡은 일을 해내는 데 힘이 많이 드는 편')
   if(test('support_and_drain_control_context'))lines.push('도움을 얻을 수 있어도 스스로 들여야 할 수고가 남음')
   if(test('rooted_support_with_activity_resource_path'))lines.push('그동안 다져 온 실력이 밑받침됨')
   if(test('selective_knowledge_support')||test('established_knowledge_support')){
    lines.push((own?'내가 스스로 계획한 일':'맡은 일')+'에 '+(test('selective_knowledge_support')?'내게 맞는 조언이나 요령만 골라':'배워 둔 방법을')+(fresh?' 새롭게 적용':' 다시 활용'))
    if(test('support_with_control_direction')||test('annual_counter_direction'))lines.push('그대로 통하지 않을 수도 있어 내 상황에 맞는 부분을 살림')
   }
   if(action){
    assert(test('expression_improvement_activity')||test('creation_completion_activity'))
    lines.push((test('creation_completion_activity')?(test('expression_improvement_activity')?'아이디어를 직접 완성하고 더 다듬은 결과를':'아이디어를 직접 완성한 결과를'):'내 생각을 표현하는 방식을 다듬어')+(fresh?' 새롭게 써 봄':' 다시 활용'))
    if(test('output_consumption'))lines.push('시간과 힘이 한정됨')
    if(test('annual_counter_direction'))lines.push('애쓴 만큼 뜻대로 풀린다는 보장은 없음')
   }
   if(test('shared_resource_allocation'))lines.push('함께 쓰는 비용이나 물품을 '+(fresh?'새로':'다시')+' 나눌 때 뜻이 다를 수 있음')
   if(own&&test('shared_resource_allocation_perspective'))lines.push('그 일에 함께 쓰는 물품도 관련')
   if(test('similar_role_independent_share'))lines.push('비슷한 역할에도 각자 쓸 몫은 따로 있음')
   assert(lines.length)
   add(lines.join('. '),u.refs)
  }
  for(const e of g.features){
   const text={
    'P1-F':'내가 내놓은 결과에 책임이 따름. 내 방식과 주변 기대가 다를 수 있음',
    'P1-S':'올해는 결과에 따르는 책임이 새롭게 눈에 띔. 실제 책임이나 직책이 늘어난다는 뜻은 아님',
    P2:'내 솜씨로 상대의 요청에 맞출 수 있으나 보여 준 실력이 다시 기대의 기준이 되거나 익숙한 방법이 걸림돌이 될 수 있음. 부담 완화 단정 금지'
   }[e.kind]
   if(e.kind==='P1-S'&&e.surface!=='hidden_known_to_annual_surface'){
    assert(e.surface==='natal_surface_present'&&e.subtype==='hidden_known_to_annual_surface')
    add('이미 책임이 따르는 가운데 올해는 그중 정해진 기준을 지키는 측면도 보임. 새로운 역할이나 책임 증가 단정 금지',[e.ref]);continue
   }
   add(text,[e.ref])
  }
  parts.push(Object.fromEntries(Object.entries(phrases).map(([a,b])=>[b,a])))
 }
 const input={연도:scope.year,독립된흐름:parts}
 assert(!/[a-zA-Z]|[\u3400-\u9fff]/.test(JSON.stringify(input)))
 assert.deepEqual(Object.values(links).flat().sort(),scope.ledger.filter(d=>d.reason==='free').map(d=>d.ref).sort())
 return {input,links}
}
