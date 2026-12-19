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
const instruction=`제목은 ‘쌓아 온 실력을 보여 줄 기회와 책임이 함께 찾아와요’처럼 올해의 개인별 두 흐름을 일상어로 선명하게 보여 주세요. 예시 문구는 복사하지 마세요. 본문은 현실적인 풀이에 가벼운 공감을 섞고 사주 용어는 생략하세요. 첫 문장에서 올해 흐름을 말하고 실제로 떠올릴 만한 생활 장면을 통해 기회와 부담을 풀어 주세요. 독자의 경험·감정을 단정하지 말고 제약을 반복 나열하지 마세요. 지원과 결과의 효과는 미확정. 신규 기회나 책임 증가를 꾸며내지 마세요. 
운로그에서 승인한 해석을 한국어 신년운세로 써요. 독자는 사주를 처음 접해요. 생년월일이나 직업, 관계를 추측하지 마세요. 판단 추가, 강도·우열·길흉 확정, 승진·취업·금전·연애 사건 예측 금지. 각 group은 독립적이며 다른 그룹으로 조건이나 제약을 옮기지 마세요. unit 간 인과는 extra에 명시된 경우만. items는 의미 ID, 의미, 기존 문단 번호. extra는 의미 ID, 기능, 연결 unit, 표면 변화 상태. 모든 의미와 반대 방향을 읽는 사람이 이해하도록 전달하고 같은 뜻은 합쳐요.
requirements_and_support는 맡은 일, support_and_self_direction은 스스로 하는 일. 선택적 지원은 필요한 조언만, 기존 지식은 익힌 방법으로. 신규 연결은 새롭게 적용, 재연결은 다시 활용. 표현·개선은 글이나 설명을 다듬는 예시, 제작·완성이 있을 때만 완성. 소모와 여력은 들일 시간과 수고. 공동 배분은 함께 쓰는 예산이나 물품, 개인 몫은 similar_role_independent_share에만. 제약과 반대 방향은 가능한 한 해당 장면 안에서 표현해요. P1-S는 올해 운에서 책임이라는 기준이 새로 드러남. 실제 역할 증가나 최초 발생 아님. P1-F는 결과에 따르는 기준과 책임, 내 방식과 요구가 어긋날 가능성. P2는 내 기술로 요구에 맞출 수도 있지만 완성작이 요구 기준이 되거나 배운 방식이 제작을 제한할 수 있음. 해결이나 부담 감소 보장 금지.
제목 25~40자. 부드러운 존댓말. 각 문단은 한 장면으로 이어져야 해요. 구체적인 예시는 조건형으로. 내부 코드, 상투적 면책, 제목 되풀이, 불필요한 조언 금지. 각 문장에는 본문에 실제로 담은 의미 ID만 연결해요. 문장 사이 공백 1개, 문단 사이 줄바꿈 2개 포함.`
const str={type:'string'}, arr=items=>({type:'array',items}), obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const schema=obj({title:str,paragraphs:arr(arr(obj({sentence:str,ids:arr(str)})))})
function request({model,mode,style,data}){
 const [lo,hi,min,max]=modes[mode]
 const structure=style==='B'?'기존 문단 번호와 전개 순서를 지키고 문장만 자연스럽게 다듬어요.':'의미를 바꾸지 않고 독자가 이해하기 쉽게 문단 순서를 구성해요.'
 return {model,store:false,max_output_tokens:3000,instructions:instruction+structure+' 본문 '+lo+'~'+hi+'자, '+min+'~'+max+'문단.',input:compact(data.input),text:{format:{type:'json_schema',name:'reading',schema,strict:true}}}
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
 if(/반드시|틀림없이|승진|합격|이직|부담이 줄|식신제살|수입이 늘|결혼|헤어지|P[12]|[a-z]+_[a-z]+/.test(result.title+body)) errors.push('claim-risk')
 return {body,length,errors,status:errors.length?'reject':'human_review_required'}
}
const jobs=[]
assert.equal(cases.filter(x=>!project(x)).length,7)
for(const x of cases.filter(x=>['A','C','E','F01','F04'].includes(x.id)&&x.targetYear===(x.id==='F04'?2030:2027))){
 const data=project(x)
 for(const model in prices) for(const [mode,style] of [['free','B'],['free','C'],['expanded','C'],['long','C']])
  jobs.push({id:x.id,mode,model,style,data})
}
assert.equal(jobs.length,40)
const cost=(model,i,o)=>{const [a,b]=prices[model];return (a*i+b*o)/1e6}
function reserve(job,spent){
 const req=request(job)
 // Byte bound plus margin for protocol/schema overhead. Planning limit, not billing enforcement.
 const ceiling=cost(job.model,Buffer.byteLength(compact(req))+4096,req.max_output_tokens)
 if(!(spent+ceiling<=2)) throw Error('Budget stop')
 return ceiling
}
const demo={title:'예전에 익힌 방법을 다시 꺼내 맡은 일을 다듬는 해',paragraphs:[[ {sentence:'가'.repeat(99),ids:jobs[0].data.keys} ],[{sentence:'나'.repeat(99),ids:['m1']}]]}
assert.deepEqual(review(demo,jobs[0]).errors,[])
assert(review(demo,jobs[2]).errors.includes('length'))
assert(review(demo,jobs[8]).errors.some(e=>e.startsWith('missing')))
assert(review({...demo,title:'반드시 승진'},jobs[0]).errors.includes('claim-risk'))
assert.throws(()=>reserve(jobs[0],2))
let total=0
for(const j of jobs) total+=reserve(j,total)
console.log({jobs:jobs.length,plannedUpperUSD:total,live:process.argv[3]==='--live'})
if(process.argv[3]!=='--live') process.exit(0)
assert(process.env.OPENAI_API_KEY,'Missing server credential')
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
 fs.writeSync(fd,compact({id,model,style,mode,ms,usage,usd,spent,raw,check,source:job.data.input})+'\n')
 console.log({id,model,style,mode,ms,spent,status:check.status})
 assert(usd>=0&&usd<=ceiling&&spent<=2)
}
fs.closeSync(fd)
