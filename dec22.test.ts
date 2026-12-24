// @vitest-environment node
import {readingSource} from './lib/stones/yearlyReadingInput';import {savedReading} from './lib/db/repositories/yearlyReadingRepository';import {it,expect} from 'vitest';
import {AsyncLocalStorage} from 'node:async_hooks';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {getPostgresClient,closePostgresClient} from './lib/db/postgres';
import {yearlyReader} from './lib/stones/yearlyReadingAI';
it('two plans, four pairs',async()=>{
 if(new URL(process.env.DATABASE_URL!).hostname!=='127.0.0.1')throw Error('isolated only');
 const ctx=new AsyncLocalStorage<number>();
 const sql=getPostgresClient(),orig=globalThis.fetch;
 const events:object[]=[], rows:object[]=[], plans:object[]=[];
 const remaining:object[]=[]; const origWarn=console.warn; console.warn=(tag,...args)=>{if(tag==="yearly.style.remaining")remaining.push({id:ctx.getStore(),stage:args[0],issues:args[1]});else if(tag==="yearly.format")remaining.push({id:ctx.getStore(),stage:args[0],attempt:args[1],issues:[args[2]]});else if(tag==="yearly.rejected")remaining.push({id:ctx.getStore(),stage:args[0],attempt:"rejected",issues:args[1]});else origWarn("test warning")}; const save=()=>writeFileSync('dec22.json',JSON.stringify({rows,events,plans,remaining}));
 const users=[randomUUID(),randomUUID()];
 for(const id of users)await sql`insert into public.users(id,created_at) values(${id},now())`;
 globalThis.fetch=async(url,init)=>{
  if(String(url)!=='https://api.openai.com/v1/responses'||events.length>=8)throw Error('limit');
  const b=JSON.parse(String(init?.body)),d=JSON.parse(b.input),stage=b.text.format.name;
  expect(d.previousSeyun).toBeUndefined();expect(d.seyun.year).toBe(2027);if(stage==='yearly_plan')expect(Object.keys(d).filter(k=>['love','career'].includes(k))).toEqual([]);
  const start=Date.now(),id=ctx.getStore()!;
  let body;
  try{
    const res=await orig(url,init);
    body=await res.clone().json();
    return res;
  }finally{
   const ms=Date.now()-start;
   events.push({id,stage,ms,prior:d.previousSeyun,target:d.seyun,day:d.dayMaster,limit:b.max_output_tokens,status:body?.status,reason:body?.incomplete_details?.reason,code:body?.error?.code,model:body?.model,rev:d.revision?.violations,plan:d.plan,theme:d.plan?.theme,usage:body?.usage});
   save();console.log('sample',id,stage,ms,body?.status);
  }
 };
 await Promise.all([0].map(id=>ctx.run(id,async()=>{
  const index=Math.floor(id/2),userId=users[index];
  const situation=([{love:'prefer_single',career:'student'},{love:'dating',career:'employed'}] as const)[id%2];
  const profile={userId,name:['가온','다온'][index],updatedAt:null,birthDate:['1995-09-18','2002-05-10'][index],birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:'solar' as const,gender:index?'female' as const:'male' as const};
  const key={userId,year:2027,...situation,profileKey:'v6:'+readingSource(profile,2027,situation).profileKey};
 const plan={"theme":"즉흥적으로 반응하기보다, 올해는 내가 지킬 기준과 순서를 글로 먼저 정해 두는 선택","strength":"강한 임수의 유연한 사고와 본래의 표현성이 올해의 정재·정관 기운을 만나면, 흩어지던 힘을 실제 기준과 꾸준함으로 묶어내는 데 강점이 생긴다.","burden":"다만 원래 빠르게 움직이려는 내적 리듬 위에 통제와 책임의 압력이 얹히면서, 사소한 어긋남에도 예민하게 반응하거나 스스로를 몰아붙이기 쉬운 해다.","basis":["일간이 강한 壬수이고 지지에 亥·子가 있어 본래 생각과 감각의 흐름이 빠르고 자기 방식으로 움직이려는 힘이 강하다.","천간의 乙이 두 번 떠 상관 성향이 두드러져, 표현·해석·판단을 먼저 내놓는 기질이 기본 바탕에 있다.","원국에 이미 丙壬 충과 午子 충이 있어, 욕구와 반응 사이의 긴장, 속도와 방향의 엇갈림이 내재돼 있다.","2027년 丁未는 정재와 정관이 함께 들어와, 올해의 작용은 확장보다 기준·책임·정리 쪽으로 힘을 실어 준다.","세운 未가 시지 午와 육합을 이루어 흩어진 추진력을 한 방향으로 모으는 근거가 생기지만, 동시에 일지 子와는 해가 되어 감정적 불편감이나 미세한 소모를 동반한다.","대운 壬午의 午가 일지 子를 충하는 흐름이 이미 깔려 있어, 올해의 정리와 통제는 도움이 되면서도 체감상 거칠고 답답하게 느껴질 수 있다.","원국에 토 기운이 약한 편이라 올해 들어오는 관성의 질서는 유익하지만, 처음부터 자연스럽기보다 의식적으로 세워야 비로소 힘이 된다."]};
 const fixed={"title":"과제나 시험 준비 전 순서를 적어 두면 덜 흔들려요","hashtags":["#과제준비","#시험계획","#마음소모줄이기"],"paragraphs":["{{name}} 님은 생각이 빠르게 이어져도, 내 방식으로 납득돼야 움직이는 분이에요. 올해는 과제나 시험 준비를 시작하기 전에 할 일 순서와 멈출 기준을 먼저 적어 두는 선택이 도움이 돼요. 머릿속에서 퍼지는 생각에 책임감까지 겹쳐서, 적어 둔 기준이 있어야 힘이 한곳으로 모이기 때문이에요.","예를 들어 제출할 자료를 만들 때도 처음 30분은 자료 찾기, 다음 40분은 정리처럼 나눠 두면 중간에 마음이 급해져도 다시 돌아올 자리가 생겨요. 잘하고 싶은 마음이 커질수록 무엇부터 적어 두면 덜 지치고 끝까지 갈 수 있을까요?"]};
 await savedReading(key,'plan',v=>v,async()=>({result:plan,basis:plan.basis}));
 await savedReading(key,'preview',v=>v,async()=>({result:fixed,basis:['fixture']}));
 const reader=yearlyReader(userId,2027,situation,profile);
  const times:number[]=[];
  try{
   const preview=await reader.readPreview();
   rows.push({id,kind:'preview',result:preview});save();
   const t=Date.now();
   const detail=await reader.readPaid(partial=>{times.push(Date.now()-t);rows.push({id,kind:'partial',result:partial,times:[...times]});save()});
   times.push(Date.now()-t);rows.push({id,kind:'paid',result:detail,times});
   expect(await reader.readPaid()).toEqual(detail);
  }catch(e){console.log('failed',id,e instanceof Error?e.name:'error',e instanceof Error && e.message.length<70 ? e.message : 'unknown')}
  save();
 })));
 for(const id of users)plans.push(...await sql`select result from public.yearly_readings where kind='plan' and user_id=${id}`);
 save();await closePostgresClient();
 console.warn=origWarn;expect(plans.length).toBe(1);expect(rows.filter((v:any)=>v.kind!=='partial').length).toBe(2);
},1100000)
