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
// Semantic slots determined by available facts only. Alternatives remain intact.
function outline(data){
 const groups=data.input.서로독립적인풀이, all=Object.assign({},...groups)
 const refs=re=>Object.keys(all).filter(k=>re.test(all[k]))
 const has=re=>refs(re).length>0
 const parts=[]
 function part(p,match,goal,...checks){
  const ids=refs(match)
  if(ids.length)parts.push({p,ids,goal,checks})
 }
 const craft=has(/직접 완성/),self=has(/스스로 계획/),peer=has(/각자/),opposed=has(/거꾸로/)
 if(self){
  part(1,/배워 둔/,'첫 문장. 올해 배운 방법을 새롭게 쓰는 두 곳을 대비. 맡은 일과 내가 직접 계획한 일 양쪽 모두.',/맡/,/직접|스스로|내가|혼자|내 손/,/배|익/,/새/)
  part(1,/조언/,'직접 하는 일에는 예전 조언 중 필요한 부분만 다시 활용.',/조언|요령/,/다시|예전|전에/)
  part(2,/원하는 대로 도움/,'도움이 늘 원하는 만큼 닿거나 방법이 그대로 맞지는 않음.',/도움|그대로/)
 }else{
  part(1,/맡은 일/,has(/이미 쌓은/)?'쌓아 온 실력을 바탕으로 배운 방법을 맡은 일에 새로 써 봄. 그대로 적용하기 어려울 수도.':has(/도움과 부담/)?'평소 도움과 부담이 공존. 예전 조언이 전부 맞지는 않아 필요한 부분만 다시 활용.':'평소에도 맡은 일이 버거울 수 있음. 예전 조언이 이번에도 전부 맞지는 않아 골라 다시 씀.',has(/이미 쌓은/)?/배|익/:/조언|요령/)
  part(1,craft?/직접 완성/:/기존 글/,craft?'내 생각을 직접 완성하고 다듬은 결과물을 '+(groups.length>1?'새롭게 써 보기.':'다시 활용. 내 기술로 상대가 바라는 바에 맞출 수 있음.'):'전에 써 둔 글이나 설명에 내 생각을 담아 다듬고 다시 활용.',craft?/완성|끝까지|마무리/:/글|설명|표현/,groups.length>1?/새/:/다시|재활용/)
  if(groups.length>1){
   part(1,/공동 비용/,'이 새 활동에서만 공동 비용이나 물품을 새로 나눌 때 각자 쓸 몫이 따로 있고 바라는 대로 되지 않을 수 있음.',/비용|예산|물품/,/각자|저마다|몫/)
   part(2,/기존 글/,'별개로 예전 글을 고쳐 쓰고, 이전에 전한 의견을 다시 풀어 설명하는 두 가지 모습. 공동 비용과 무관.',/글/,/설명|의견/)
  }
  part(2,/책임/,has(/새롭게 눈에/)?'올해 결과에 대한 책임이 새롭게 눈에 띔. 내 뜻과 상대의 기대가 다를 수 있음. 책임 증가 아님.':'내가 내놓은 결과에 따르는 책임. 내 방식과 상대의 기대가 엇갈릴 수도.',/책임/,/기대|원하|원한|바라|바란|요구/)
  part(2,/거꾸로/,'내 솜씨로 요구에 맞춰도 완성작이 도리어 요구 기준이 되고 익숙한 방법이 발목을 잡을 수도.',/기준/,/익숙|배운|익힌/)
  part(2,/시간과 수고/,groups.length>1?'두 경우 모두 시간과 힘이 한정됨. 새 활동에 한해 노력만큼 성과가 나지 않을 수도.':'시간과 노력이 한정되고 공들인 만큼 결과가 나오지 않을 수도.',/시간|수고|공들|노력/)
 }
 if(groups.length===1)part(2,/공동 비용|공동 물품|각자/,(self?'직접 하는 일에 쓸 ':'')+'공동 비용이나 물품을 다시 나눈다면 '+(peer?'비슷한 역할에도 각자 쓸 몫이 따로 있고 ':'')+'원하는 대로 되지 않을 수 있음.',/예산|비용|물품/,peer?/각자|저마다|몫/:/다시|새로/)
 if(opposed)parts.find(x=>x.goal.includes('내 기술')).ids.push(...refs(/거꾸로/))
 assert.deepEqual(new Set(parts.flatMap(x=>x.ids)),new Set(data.keys))
 return parts
}
const str={type:'string'},obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const yearStyle=`운로그의 무료 신년운세 작가입니다. 친근하고 현실적인 존댓말로 서로 이어지는 두 문단을 씁니다. 판단은 제공한 문장별 의미로 한정하고 사건이나 심리, 인물, 직업을 지어내지 마세요. 좋은 문체의 예시만 참고하세요.
내가 가진 재능을 발휘하며 실력을 보여 주는 한 해
2027년은 그동안 쌓아 온 경험과 자신만의 노하우를 적극적으로 활용하는 해예요. 특히 직접 아이디어를 내고 무언가를 만들어 내는 일에서 자신의 능력을 발휘하기 좋겠어요.
다만 자신의 방식대로 일을 풀어나가고 싶은 마음과 주변에서 기대하는 방향이 달라 고민이 생길 수도 있어요. 여러 사람과 함께하는 일이라면 시간이나 비용을 어떻게 나눌지도 신경 써야 하는 시기예요.

표현을 그대로 베끼지 마세요. 제목 세 가지는 28자, 32자, 38자 정도의 자연스러운 한 문장으로 올해 무엇을 하게 되는지 들려주세요. 각 줄마다 같은 뜻의 짧은 버전과 조금 더 따뜻하게 풀어 쓴 버전을 주세요. 두 버전 모두 그 줄의 필수 뜻을 온전히 담고, 앞뒤 어느 버전과도 호응하게 쓰세요. 첫 줄은 연도로 시작. 모든 문장 끝은 요. 또는 죠. 생활 속 동사로 표현하고 내부 용어, 잔소리, 진부한 면책, 인과관계 추가 금지.`
function request({model,parts,data}){
 const fields={titles:obj({one:str,two:str,three:str})},lines={}
 parts.forEach(({p,goal},i)=>{
  fields['line'+i]=obj({short:str,warm:str})
  lines['line'+i]=p+'문단. '+goal
 })
 return {model,store:false,max_output_tokens:1800,instructions:yearStyle,input:compact({연도:data.input.해당연도,짧은문장목표:Math.floor(183/parts.length),긴문장목표:Math.floor(235/parts.length),lines}),text:{format:{type:'json_schema',name:'reading',schema:obj(fields),strict:true}}}
}
function review(result,{parts,data}){
 const n=s=>[...s].length
 const safe=s=>!/[\r\n]|반드시|직장|부서|승진|관리자|상사|팀장|수익|갈등|책임이 커|책임이 늘|인정받|기회가 늘|새 직|성공|상승|부담이 줄|제약|재분배/.test(s)
 const titles=Object.values(result.titles)
 const title=titles.find(t=>safe(t)&&n(t)>=25&&n(t)<=40)
 const options=parts.map(({checks},i)=>Object.values(result['line'+i]).filter(s=>safe(s)&&/(요|죠)[.!]$/.test(s)&&checks.every(re=>re.test(s))))
 const errors=[]
 if(!title)errors.push('title')
 options.forEach((o,i)=>{if(!o.length)errors.push('line'+i)})
 let best=null
 function choose(i,paragraphs){
  if(i===parts.length){
   const body=paragraphs.map(p=>p.map(s=>s.sentence).join(' ')).join('\n\n')
   const length=n(body)
   if(length>=180&&length<=250&&(!best||Math.abs(length-224)<Math.abs(best.length-224)))best={body,length,paragraphs}
   return
  }
  const {p,ids}=parts[i]
  for(const sentence of options[i]){
   paragraphs[p-1].push({sentence,ids})
   choose(i+1,paragraphs)
   paragraphs[p-1].pop()
  }
 }
 choose(0,[[],[]])
 if(!best&&!errors.length)errors.push('length')
 return {title,...best,errors,status:errors.length?'reject':'human_review_required'}
}
const jobs=[]
assert.equal(cases.filter(x=>!project(x)).length,7)
for(const x of cases.filter(x=>['A','C','E','F01','F04'].includes(x.id)&&x.targetYear===(x.id==='F04'?2030:2027))){
 const data=brief(project(x)),parts=outline(data)
 jobs.push({id:x.id,mode:'free',style:'slots',model:'gpt-4.1',data,parts})
}
assert.equal(jobs.length,5)
const cost=(model,i,o)=>{const [a,b]=prices[model];return (a*i+b*o)/1e6}
function reserve(job,spent){
 const req=request(job)
 // Byte bound plus margin for protocol/schema overhead. Planning limit, not billing enforcement.
 const ceiling=cost(job.model,Buffer.byteLength(compact(req))+4096,req.max_output_tokens)
 if(!(spent+ceiling<=1)) throw Error('Budget stop')
 return ceiling
}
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
 fs.writeSync(fd,compact({id,model,style,mode,ms,usage,usd,spent,raw,check,source:job.data.input,links:job.data.links,outline:job.parts.map(({goal,ids})=>({goal,ids}))})+'\n')
 console.log({id,model,style,mode,ms,spent,status:check.status})
 assert(usd>=0&&usd<=ceiling&&spent<=1)
}
fs.closeSync(fd)
