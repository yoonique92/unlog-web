// Node 22+. Offline by default. Only use with the reviewed CI fixture.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const raw=fs.readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(raw).digest('hex'),'254ac68c6111acbf5a6a8b3e7ace6696a8d3005785281ebed6c477a7e1ac304b')
const cases=JSON.parse(raw)
const modes={free:[180,250,2,2],expanded:[350,500,3,4],long:[650,900,5,6]}
const prices={'gpt-4.1-mini':[0.4,1.6],'gpt-4.1':[2,8]}
const compact=x=>JSON.stringify(x)
function project({plan,copy,targetYear}) {
 if(copy.status!=='generated') return null
 const claims=[], order=plan.body.paragraphs
 const groups=plan.groups.map((group,g)=>{
  const ids=group.units.map(u=>u.unitId)
  const units=ids.map((id,i)=>{
   const meanings=copy.previewScope.deliveries.filter(d=>d.unitId===id&&d.groupId===group.groupId&&d.disposition!=='deferred')
   assert(meanings.length)
   const items=meanings.map(d=>{
    assert(['compressed','direct'].includes(d.disposition)&&/^[a-z_]+$/.test(d.code)&&d.code!=='daeun_mediated')
    const key='m'+(claims.push(d.meaningId))
    return [key,d.code,order.findIndex(p=>p.expressionIds.includes(d.expressionId))+1]
   })
   return {unit:i+1,topic:id.split('|')[0],items}
  })
  const extra=plan.annualRolePreview.candidates.filter(c=>c.groupId===group.groupId).map(c=>{
   const linked=c.unitIds.map(id=>ids.indexOf(id)+1)
   assert(linked.every(Boolean))
   return ['m'+claims.push(c.id),c.kind,linked,c.surface?.familyBackground?.status??null]
  })
  return {group:g+1,units,extra}
 })
 assert.equal(claims.length,copy.previewScope.deliveries.filter(d=>d.disposition!=='deferred').length+plan.annualRolePreview.candidates.length)
 const input={year:targetYear,groups}
 assert(!/natal\.|daeun\.|hidden:|[\u3400-\u9fff]|birth|profile|email/i.test(compact(input)))
 return {input,keys:claims.map((_,i)=>'m'+(i+1))}
}
// A brief references one unit or function. Keep the expanded ID map local.
function brief(data){
 const links={}, groups=[]
 for(const g of data.input.groups){
  const facts={}
  function add(text,refs){
   const key=facts[text]??='해석'+(Object.keys(links).length+1)
   ;(links[key]??=[]).push(...refs)
  }
  for(const unit of g.units){
   const codes=new Set(unit.items.map(i=>i[1]))
   const has=c=>codes.has(c)
   const self=unit.topic==='support_and_self_direction'
   const active=has('activity_to_resource_path')
   const shared=has('shared_resource_allocation')
   const newer=has('annual_connection_added')
   assert(newer!==has('existing_structure_reconnected'))
   const parts=[]
   if(has('support_under_control_or_drain_context'))parts.push('본래 맡은 일에 힘이 많이 들고 제약이 따르기 쉬움')
   if(has('support_and_drain_control_context'))parts.push('본래 도움과 부담이 함께 따름')
   if(has('rooted_support_with_activity_resource_path'))parts.push('이미 쌓은 실력이 밑받침됨')
   if(has('selective_knowledge_support')||has('established_knowledge_support')){
    assert(self||has('external_requirements'))
    parts.push((self?'스스로 계획한 일':'맡은 일')+'에 '+(has('selective_knowledge_support')?'필요한 조언이나 요령만 골라':'배워 둔 방법을')+(newer?' 새롭게 적용':' 다시 활용'))
    if(self&&has('shared_resource_allocation_perspective'))parts.push('직접 하는 일에 쓸 공동 물품을 나눌 때와도 관련')
    if(has('support_with_control_direction')||has('annual_counter_direction'))parts.push('원하는 대로 도움을 얻거나 그대로 적용하기는 어려울 수도')
   }
   if(active){
    assert(has('expression_improvement_activity'))
    parts.push((has('creation_completion_activity')?'아이디어를 직접 완성하고 다듬은':'생각을 표현하거나 기존 글과 설명을 다듬은')+' 결과를 '+(newer?'새롭게 써 봄':'다시 살림'))
    if(has('output_consumption'))parts.push('시간과 수고가 들고 여력이 한정됨')
    if(has('annual_counter_direction'))parts.push('들인 만큼 성과가 난다고 볼 수 없음')
   }
   if(shared)parts.push((active?'이 활동에서만 ':'')+'공동 비용이나 물품을 '+(newer?'새롭게':'다시')+' 나눌 수 있으며 뜻대로 나뉘지 않을 수도')
   if(has('similar_role_independent_share'))parts.push('비슷한 역할을 맡아도 각자 쓸 몫이 따로 있음')
   assert(parts.length)
   add(parts.join('. '),unit.items.map(i=>i[0]))
  }
  for(const [id,kind,units,state] of g.extra){
   assert(units.length)
   const text={
    'P1-F':'내가 표현하거나 만든 결과에는 책임과 기준도 따름. 내 방식과 주변의 기대가 엇갈릴 수 있음',
    'P1-S':'올해 운에서 결과에 대한 책임이 새롭게 눈에 띔. 실제 직책 변화나 책임 증가로 쓰지 말 것',
    'P2':'자기 기술로 요구에 맞출 수 있으나 완성한 결과가 거꾸로 요구 기준이 될 수도 있고 익숙한 방법이 만들 때 걸림돌이 될 수도 있음. 부담 완화 단정 금지'
   }[kind]
   assert(text)
   if(kind==='P1-S')assert(state==='hidden_known_to_annual_surface')
   add(text,[id])
  }
  groups.push(Object.fromEntries(Object.entries(facts).map(([t,k])=>[k,t])))
 }
 assert.deepEqual(Object.values(links).flat().sort(),[...data.keys].sort())
 const input={해당연도:data.input.year,서로독립적인풀이:groups}
 assert(!/[a-zA-Z]|[\u3400-\u9fff]/.test(compact(input)))
 return {input,links,keys:Object.keys(links)}
}
const instruction=`당신은 운로그의 한국어 신년운세 편집자입니다. 아래 글은 독자가 고른 말투와 호흡의 예시입니다. 예시의 사주 해석이나 문구를 다른 사람에게 옮기지 마세요.

내가 가진 재능을 발휘하며 실력을 보여 주는 한 해

2027년은 그동안 쌓아 온 경험과 자신만의 노하우를 적극적으로 활용하는 해예요. 특히 직접 아이디어를 내고 무언가를 만들어 내는 일에서 자신의 능력을 발휘하기 좋겠어요.

다만 자신의 방식대로 일을 풀어나가고 싶은 마음과 주변에서 기대하는 방향이 달라 고민이 생길 수도 있어요. 여러 사람과 함께하는 일이라면 시간이나 비용을 어떻게 나눌지도 신경 써야 하는 시기예요.

입력의 한국어 풀이만 근거로 이 사람의 올해를 그려 주세요. 첫 문단은 올해 무엇을 어떻게 해 볼 수 있는지 쉬운 동사로. 둘째 문단은 그때 부딪힐 수 있는 현실적인 어려움을 공감하며 짚어요. 개인별 차이가 드러나는 제목을 붙이세요. 생활 장면은 입력에 있을 때만 조건형으로. 직장·상사·관계·감정·성과·새 기회나 업무 증가를 지어내지 마세요. 같은 뜻은 한 번만 풀되 독립된 풀이 사이에 원인·조건을 섞지 마세요. 모든 해석의 제약과 반대 방향을 해당 부분에 녹이세요. 면책성 결론, 상투적 응원, 기술 용어, 명사 나열, 과도한 경어 금지.
제목 공백 포함 25~40자, 본문 180~250자 정확히 2문단. 전체 210자 안팎, 문단마다 두세 문장. 문장마다 실제로 전달한 해석 번호만 ids에 기재하고 모든 번호의 뜻을 빠짐없이 전달하세요. 문장 사이 공백 하나와 문단 사이 줄바꿈 두 개 포함.`
const str={type:'string'}, arr=items=>({type:'array',items}), obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
function request({data,model,revision}){
 const schema=obj({title:str,paragraphs:arr(arr(obj({sentence:str,ids:arr({...str,enum:data.keys})})))})
 return {model,store:false,max_output_tokens:1500,instructions:instruction,input:compact({...data.input,revision}),text:{format:{type:'json_schema',name:'reading',schema,strict:true}}}
}
function review(result,{mode,data}){
 const errors=[],seen=new Set(),[lo,hi,min,max]=modes[mode]
 const body=result.paragraphs.map(p=>p.map(({sentence,ids})=>{
  if(!sentence.trim()||/[\r\n]/.test(sentence)||!ids.length) errors.push('sentence')
  for(const id of ids) seen.add(id)
  return sentence
 }).join(' ')).join('\n\n')
 const length=[...body].length
 if(length<lo||length>hi) errors.push('length')
 if([...result.title].length<25||[...result.title].length>40||/[\r\n]/.test(result.title)) errors.push('title')
 if(result.paragraphs.length<min||result.paragraphs.length>max||result.paragraphs.some(p=>!p.length)) errors.push('paragraphs')
 for(const key of data.keys) if(!seen.has(key)) errors.push('missing '+key)
 for(const key of seen) if(!data.keys.includes(key)) errors.push('unknown '+key)
 if(/관리자|상사|팀장|직장|이직|반드시|틀림없이|승진|합격|이직|부담이 줄|식신제살|수입이 늘|결혼|헤어지|P[12]|[a-z]+_[a-z]+/.test(result.title+body)) errors.push('claim-risk')
 return {body,length,errors,status:errors.length?'reject':'human_review_required'}
}
const jobs=[]
assert.equal(cases.filter(x=>!project(x)).length,7)
for(const x of cases.filter(x=>['A','C','E','F01','F04'].includes(x.id)&&x.targetYear===(x.id==='F04'?2030:2027))){
 const data=brief(project(x))
 for(const model in prices)jobs.push({id:x.id,mode:'free',style:'voice',model,data})
}
assert.equal(jobs.length,10)
assert.equal(jobs.filter((_,i)=>i%2===0).flatMap(j=>Object.values(j.data.links).flat()).length,107)
assert.equal(jobs.at(-1).data.input.서로독립적인풀이.length,3)
assert(!compact(jobs[0].data.input).includes('공동'))
assert(!compact(jobs[4].data.input).includes('각자'))
assert(!compact(jobs[6].data.input).includes('책임'))
const cost=(model,i,o)=>{const [a,b]=prices[model];return (a*i+b*o)/1e6}
function reserve(job,spent){
 const req=request(job)
 // Byte bound plus margin for protocol/schema overhead. Planning limit, not billing enforcement.
 const ceiling=cost(job.model,Buffer.byteLength(compact(req))+4096,req.max_output_tokens)
 if(!(spent+ceiling<=1)) throw Error('Budget stop')
 return ceiling
}
const demo={title:'예전에 익힌 방법을 다시 꺼내 맡은 일을 다듬는 해',paragraphs:[[ {sentence:'가'.repeat(99),ids:jobs[0].data.keys} ],[{sentence:'나'.repeat(99),ids:['해석1']}]]}
assert.deepEqual(review(demo,jobs[0]).errors,[])
assert(review({...demo,title:'반드시 승진'},jobs[0]).errors.includes('claim-risk'))
assert(review({...demo,paragraphs:[]},jobs[0]).errors.some(x=>x.startsWith('missing')))
assert.throws(()=>reserve(jobs[0],1))
let total=0
for(const j of jobs)total+=reserve(j,total)
console.log({firstPass:jobs.length,estimate:total})
if(process.argv[3]!=='--live')process.exit(0)
assert(process.env.OPENAI_API_KEY)
const fd=fs.openSync('pilot-results.jsonl','wx',0o600)
let spent=0
for(const job of jobs){
 if(job!==jobs[0]) await new Promise(resolve=>setTimeout(resolve,1500))
 const ceiling=reserve(job,spent)
 const {id,model,style,mode}=job,start=Date.now()
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
 headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:compact(request(job))})
 if(!response.ok){
   const detail=(await response.json().catch(()=>({}))).error
   const label=['insufficient_quota','invalid_api_key','rate_limit_exceeded','model_not_found','billing_hard_limit_reached','invalid_json_schema','unsupported_parameter','insufficient_permissions','missing_scope'].find(c=>c===detail?.code||c===detail?.type)
   throw Error('Stopped at HTTP '+response.status+' '+(label??'unclassified'))
 }
 const {usage,output,status}=await response.json()
 const ms=Date.now()-start,usd=cost(model,usage.input_tokens,usage.output_tokens)
 spent+=usd
 const raw=output.flatMap(o=>o.content??[]).find(c=>c.type==='output_text')?.text
 let check={status:'reject',errors:['incomplete']}
 if(status==='completed'&&raw) {
  try{check=review(JSON.parse(raw),job)}catch{check.errors=['invalid format']}
 }
 fs.writeSync(fd,compact({id,model,style,mode,ms,usage,usd,spent,raw,check,source:job.data.input,links:job.data.links,attempt:job.revision?2:1})+'\n')
 console.log({id,model,style,mode,ms,spent,status:check.status})
 assert(usd>=0&&usd<=ceiling&&spent<=1)
 if(check.errors.length&&!job.revision&&check.body){jobs.push({...job,revision:{초안:check.body,제목:JSON.parse(raw).title,글자수:check.length,검사결과:check.errors,수정요청:"누락한 의미를 본문에 풀고 제목과 분량을 다시 확인하세요. 210자에 맞추고 각 문장에 정확한 번호를 기재하세요."}})}
}
fs.closeSync(fd)
