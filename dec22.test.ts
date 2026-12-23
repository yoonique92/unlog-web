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
 const remaining:object[]=[]; const origWarn=console.warn; console.warn=(tag,...args)=>{if(tag==="yearly.style.remaining")remaining.push({id:ctx.getStore(),stage:args[0],issues:args[1]});else if(tag==="yearly.format")remaining.push({id:ctx.getStore(),stage:args[0],attempt:args[1],issues:[args[2]]});else origWarn("test warning")}; const save=()=>writeFileSync('dec22.json',JSON.stringify({rows,events,plans,remaining}));
 const users=[randomUUID(),randomUUID()];
 for(const id of users)await sql`insert into public.users(id,created_at) values(${id},now())`;
 globalThis.fetch=async(url,init)=>{
  if(String(url)!=='https://api.openai.com/v1/responses'||events.length>=8)throw Error('limit');
  const b=JSON.parse(String(init?.body)),d=JSON.parse(b.input),stage=b.text.format.name;
  expect(d.previousSeyun.year).toBe(2026);expect(d.previousSeyun.ganzhi).toBe('丙午');if(stage==='yearly_plan')expect(Object.keys(d).filter(k=>['love','career'].includes(k))).toEqual([]);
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
  const key={userId,year:2027,...situation,profileKey:'v4:'+readingSource(profile,2027,situation).profileKey};
 const plan={"theme":"정면충돌로 밀어붙이던 흐름에서, 관계와 일정과 돈의 기준을 맞추며 책임의 틀 안으로 들어가는 해다.","strength":"강한 壬水와 월지 酉의 정인이 버티는 바탕 위에 세운 丁未의 정재·정관이 얹혀, 생활과 일의 우선순위를 정하고 지속성을 붙이는 힘이 살아난다.","burden":"다만 원국의 午子 충과 대운 壬午의 충이 계속된 가운데 세운 未가 일지 子를 해하므로, 겉으로는 맞춰가도 속에서는 예민함과 피로가 남기 쉽다.","basis":["원국은 수 3, 화 2, 목 2, 금 1, 토 0의 강한 壬水에 월지 酉 정인이 받치고 시주 丙午의 편재·정재가 맞은편에 서 있어, 스스로의 추진력과 바깥의 요구가 함께 큰 구조다; 다만 일지 子와 시지 午의 충, 일지 子와 월지 酉의 파가 이미 깔려 있어 한 방향으로만 안정되기보다는 늘 조정이 필요하다.","작년 2026년 丙午는 천간 丙 편재와 지지 午 정재로 재성의 열기가 앞섰고, periodLinks의 prior처럼 일지 子와 세운 午가 충했으며 decade에서도 일지 子와 대운 午가 충해 원국의 午子 충을 다시 흔들었다; 올해 2027년 丁未는 천간 丁 정재에 지지 未 정관으로 바뀌어 돈의 문제에 역할과 책임의 언어가 붙고, periodLinks의 target처럼 시지 午와 세운 未가 육합을 이루어 시간표와 행동 방식은 묶이지만, 일지 子와 세운 未의 해가 있어 정면충돌 대신 미묘한 불편이 남는 쪽으로 결이 달라진다.","연애에서는 원국의 일지 子와 시지 午의 충 때문에 가까워질수록 속도 차이와 감정의 온도 차이를 의식하기 쉽고, 대운 壬午도 일지 子를 다시 충해 끌림과 거리 조절이 동시에 작동한다; 올해는 세운 未가 시지 午와 육합이라 함께 맞춰가는 생활감과 현실적 조율이 강조되지만, 반대 근거로 일지 子와 세운 未의 해가 있어 말로 다 하지 않은 서운함이나 섬세한 반응 차이는 남는다.","돈에서는 원국 시주 丙午의 편재·정재와 올해 세운 丁의 정재가 이어져 금전 감각을 더 구체적으로 다루게 하고, 작년 丙午의 편재 중심 흐름보다 올해는 정재라서 기준·배분·지속성 쪽으로 무게가 이동한다; 다만 대운 천간 壬 비견과 원국 일지 子의 겁재 성향이 함께 있어 자기 판단, 주변 요청, 지출 우선순위가 섞이면 분산감도 생긴다.","진로에서는 원국 월간·연간의 乙 상관과 월지 酉 정인이 있어 생각을 내고 정리하는 힘이 분명한데, 올해 세운 未의 정관이 들어오면서 역할, 규정, 책임, 공식적 기준을 더 의식하는 흐름이 생긴다; 다만 원국 오행에 토가 없고 상관이 중복되어 있어 자유롭게 처리하던 방식과 관리받는 방식 사이의 긴장은 함께 남는다.","생활 리듬과 인간관계에서는 원국의 丙壬 충과 午子 충 때문에 에너지 배분이 급해지기 쉽고, 대운 午도 일지 子를 계속 충해 바깥 일정이 안쪽 컨디션을 흔들 수 있다; 그래도 올해는 세운 未가 시지 午와 육합하여 리듬을 한 덩어리로 묶고 관계에서도 예의와 역할의 선을 세우는 데 도움을 주지만, 반대 근거로 일지 子-세운 未의 해가 있어 작은 말투나 뉘앙스 차이를 예민하게 느끼는 면은 남는다."]};
 const fixed={"title":"흔들리던 흐름을 정리하고 책임의 기준을 세우는 해","hashtags":["#기준정리","#책임의해","#생활리듬"],"paragraphs":["{{name}} 님은 생각이 빠르고, 하고 싶은 방향이 보이면 바로 움직이는 분이에요. 2026년엔 부딪치며 판을 바꾸는 힘이 컸다면, 2027년은 관계와 일정, 돈의 기준을 맞추며 오래 가는 방식을 익혀요.","작년엔 정면충돌의 압박이 앞섰지만, 올해는 시지의 오와 올해의 미(未)가 묶이며 시간표와 역할을 정리해 줘요. 다만 일지의 자와는 불편이 남아 속으론 예민할 수 있으니, 어떤 약속과 지출부터 선을 그어야 덜 흔들릴까요?"]};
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
