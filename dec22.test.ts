// @vitest-environment node
import {it,expect} from 'vitest';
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
  if(String(url)!=='https://api.openai.com/v1/responses'||events.length>=46)throw Error('limit');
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
 await Promise.all([0,1,2,3].map(id=>ctx.run(id,async()=>{
  const index=Math.floor(id/2),userId=users[index];
  const situation=([{love:'prefer_single',career:'student'},{love:'dating',career:'employed'}] as const)[id%2];
  const profile={userId,name:['가온','다온'][index],updatedAt:null,birthDate:['1995-09-18','2002-05-10'][index],birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:'solar' as const,gender:index?'female' as const:'male' as const};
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
 console.warn=origWarn;expect(plans.length).toBe(2);expect(rows.filter((v:any)=>v.kind!=='partial').length).toBe(8);
},1100000)
