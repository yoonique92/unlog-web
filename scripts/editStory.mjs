// Node 22+. Offline by default. Only use with the reviewed CI fixture.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const raw=fs.readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(raw).digest('hex'),'254ac68c6111acbf5a6a8b3e7ace6696a8d3005785281ebed6c477a7e1ac304b')
import {freeStoryScope,storyBrief} from './freeStoryScope.mjs'
const cases=JSON.parse(raw),compact=JSON.stringify
const scopes=cases.map(freeStoryScope)
assert.equal(scopes.filter(Boolean).length,27)
const entries=scopes.filter(Boolean).flatMap(s=>s.ledger)
const counts=Object.fromEntries(['free','previous_detail','allocation_detail'].map(reason=>[reason,entries.filter(e=>e.reason===reason).length]))
assert.equal(entries.length,549+24)
assert.equal(counts.previous_detail,37)
assert.equal(entries.filter(e=>e.code.startsWith('P')&&e.reason==='free').length,24)
assert(!entries.some(e=>e.reason!=='free'&&e.code==='annual_counter_direction'))
for(const s of scopes)assert.deepEqual(storyBrief(s),storyBrief(s))
const fixtures=cases.filter(x=>['A','C','E','F01','F04'].includes(x.id)&&x.targetYear===(x.id==='F04'?2030:2027))
const jobs=fixtures.map(x=>({id:x.id,data:storyBrief(freeStoryScope(x)),model:'gpt-5.4'}))
assert.equal(jobs.length,5)
for(const j of jobs){
 const input=compact(j.data.input)
 assert.equal(input.includes('비용'),j.id==='F01')
 if(j.id==='F04')assert.equal(j.data.input.독립된흐름.length,3)
}
assert.throws(()=>freeStoryScope({...fixtures[0],plan:{...fixtures[0].plan,groups:[]}}))
console.log(counts)
if(process.argv[3]==='--ledger')fs.writeFileSync('ledger.json',compact(scopes.map((s,i)=>s&&{id:cases[i].id,...s,links:storyBrief(s).links})))
const instructions=`운로그의 한국어 신년운세 작가입니다. 독자가 좋아한 시안의 리듬과 친근한 해요체를 참고하세요.
제목 예시: 쌓아 온 실력을 맡은 일에 새롭게 써 보는 한 해
2027년에는 그동안 쌓은 실력을 조금 다른 방식으로 발휘할 수 있어요. 배워 두고도 제대로 활용하지 못했던 기술이나 자신만의 노하우가 있다면, 올해는 이를 실제로 활용해 보기 좋은 시기예요.

다만 내가 잘하는 일과 주변에서 기대하는 모습이 달라 고민이 생길 수도 있어요. 특히 여러 사람과 함께하는 일에서는 비슷한 역할을 맡더라도 각자가 기대하는 부분이 다를 수 있답니다. 올해는 자신의 능력을 발휘하면서도 무리하지 않는 선을 찾는 것이 중요해요.

위 예시의 내용은 근거가 아닙니다. 이번 사람의 입력에 있는 이야기만 쓰세요. 사주 용어, 면책성 결론, 명사 나열, 회사나 글쓰기 예시, 직책·책임 증가, 업무량 변화, 좋은 결과 예측, 과거·감정 추측 금지. 공동 비용이나 물품은 입력에 있을 때만 허용. 독립된 흐름의 조건과 원인을 섞지 마세요. 같은 내용은 통합하고 모든 의미에 있는 기회와 제약을 자연스럽게 풀어 주세요. 긴장과 제한은 왜 그런지 구체적으로 연결하세요. 새로 적용하는 것과 다시 쓰는 것을 구분하세요.
다른 초안 두 개를 작성하세요. 첫 초안은 독자에게 직접 들려주듯, 둘째는 특히 현실에서 공감할 만한 말로. 각각 제목 2개(공백 포함 28~36자, 25자 미만 금지), 두 문단(각각 95~115자, 합계 180~250자). 첫 문단은 연도로 시작해 올해 어떤 점이 돋보이는지, 둘째는 그 과정에서 엇갈릴 수 있는 부분과 기억할 한 가지. 각 문단에 담은 의미 번호를 별도 배열에 기재하고 실제로 표현하지 않은 뜻은 표기하지 마세요.`
const str={type:'string'},obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const previous=fs.readFileSync('first.jsonl')
assert.equal(createHash('sha256').update(previous).digest('hex'),'948bd1a39bea62a2f67c800edf224472e0c2df0acd24a2e573f2c035d8d9fb5b')
const drafts=previous.toString().trim().split('\n').map(l=>JSON.parse(l))
function request({id,data,model}){
 const previous=drafts.find(d=>d.id===id)
 assert.deepEqual(previous.data,data)
 const editing=`
이제 위 지침으로 쓴 초안을 출간 직전 편집하세요. 독자가 어떤 걸 할 수 있는지 떠올리게 하는 평범한 한국말을 쓰세요. 초안이 추상적이므로 처음부터 다시 써도 됩니다. 특히 '살려 쓰다, 방식을 가려내다, 맞출 선, 기준을 잡다, 조정하다, 돋보여요, 흐름, 한정된 힘' 같은 번역투를 쓰지 마세요. 시간과 힘의 한계는 '잘해내고 싶은 마음에 무리하면 부담스러울 수 있어요' 정도의 일상어로 풀 수 있어요. 어떤 사람인지 이미 안다고 가정하지 마세요. 내 생각을 어떻게 전하느냐, 내 실력과 사람들이 바라는 것 사이의 간격처럼 입력에 있는 고민 하나를 구체적으로 풀어주세요. ‘주변의 기대’가 입력에 없으면 추가하지 마세요. 담백한 말투로 각 문단 2~3문장씩 총 5문장, 전체 220자 내외. 문장별 주어와 목적어를 분명히 하고 읽어 보고 어색하면 다듬으세요. 제목에는 연도를 빼고 끝은 '한 해'나 '해요'로. 같은 뜻의 번호도 빠짐없이 연결하세요. 초안의 누락이나 과장은 한국어 근거에 따라 바로잡으세요. 두 초안의 좋은 점을 살린 최종안 하나만 반환하세요.`

 const ids={type:'array',items:{type:'string',enum:Object.keys(data.links)}}
 const draft=obj({title:str,alternative:str,first:str,second:str,firstIds:ids,secondIds:ids})
 return {model,store:false,max_output_tokens:3000,...(model==='gpt-5.4'?{reasoning:{effort:'low'}}:{}),instructions:instructions+editing,input:compact({근거:data.input,초안:JSON.parse(previous.raw),검사:previous.reviews.map(c=>c.errors)}),text:{format:{type:'json_schema',name:'stories',schema:obj({final:draft}),strict:true}}}
}
function check(d,data){
 const errors=[],len=t=>[...t].length
 const title=[d.title,d.alternative].find(t=>len(t)>=25&&len(t)<=40&&!/[\r\n]/.test(t))
 if(!title)errors.push('title')
 const body=d.first+'\n\n'+d.second,all=(title||'')+body
 if(len(body)<180||len(body)>250||[d.first,d.second].some(p=>!p.trim()||/[\r\n]/.test(p)||!/(요|죠)[.!]$/.test(p)))errors.push('body')
 const keys=new Set([...d.firstIds,...d.secondIds])
 if(!d.firstIds.length||!d.secondIds.length||Object.keys(data.links).some(k=>!keys.has(k)))errors.push('refs')
 if(/반드시|직장|부서|이직|관리자|승진|수입|투자|상사|팀장|책임이 (늘|커)|합격|퇴사|무조건|보장|회사|예산|기획안/.test(all))errors.push('risk')
 if(!compact(data.input).includes('비용')&&/비용|물품|각자.*몫/.test(all))errors.push('scope')
 return {title,body,length:len(body),errors}
}
const prices={'gpt-5.4':[2.5,15],'gpt-4.1':[2,8]}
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
console.log({maximumEstimate:total})
const bad={title:'짧음',alternative:'짧음',first:'승진',second:'',firstIds:[],secondIds:[]}
assert.deepEqual(check(bad,jobs[0].data).errors,['title','body','refs','risk'])
assert.throws(()=>reserve(jobs[0],1))
if(process.argv[3]!=='--live')process.exit(0)
assert(process.env.OPENAI_API_KEY)
const fd=fs.openSync('pilot-results.jsonl','wx',0o600)
let spent=0
for(let i=0;i<jobs.length;i++){
 const job=jobs[i], ceiling=reserve(job,spent)
 const {id,model,data}=job,start=Date.now()
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
 headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:compact(request(job))})
 if(!response.ok){
  const code=(await response.json().catch(()=>({}))).error?.code
  if(i===0&&model==='gpt-5.4'&&(code==='model_not_found'||response.status===403)){
   for(const j of jobs)j.model='gpt-4.1'
   i--;continue
  }
  throw Error('Stopped at HTTP '+response.status)
 }
 const {usage,output,status}=await response.json()
 const ms=Date.now()-start,usd=cost(model,usage.input_tokens,usage.output_tokens)
 spent+=usd
 const raw=output.flatMap(o=>o.content??[]).find(c=>c.type==='output_text')?.text
 const reviews=status==='completed'&&raw?Object.values(JSON.parse(raw)).map(d=>check(d,data)):[]
 fs.writeSync(fd,compact({id,model,ms,usage,usd,spent,raw,reviews,data})+'\n')
 console.log({id,model,ms,spent,count:reviews.length})
 assert(usd>=0&&usd<=ceiling&&spent<=1)
}
fs.closeSync(fd)
