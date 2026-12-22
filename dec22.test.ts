// @vitest-environment node
import {it,vi,expect} from 'vitest';
import {writeFileSync} from 'node:fs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {generateReading,parsePreview} from './lib/stones/yearlyReadingAI';
import {readingSource} from './lib/stones/yearlyReadingInput';
vi.mock('./lib/db/repositories/yearlyReadingRepository',()=>({savedReading:vi.fn()}));
it('four isolated charts and labels',async()=>{
 const rows:object[]=[];
 const original=globalThis.fetch;
 const ctx = new AsyncLocalStorage<{ledger:object[],memo:Map<string,unknown>,id:number}>();
 let calls=0;
 globalThis.fetch=async (url,init)=>{
   const t=ctx.getStore()!;
   const key=String(init?.body);
   const stage=JSON.parse(key).text.format.name;
   if(t.memo.has(key))return Response.json(t.memo.get(key));
   if(++calls>24 || String(url)!=='https://api.openai.com/v1/responses') throw Error('policy');
   const start=Date.now();
   let body, status;
   try{
     const response=await original(url,init);
     status=response.status;
     body=await response.clone().json();
     if(body.status==='completed' && stage!=='yearly_preview')t.memo.set(key,body);
     return response;
   }finally{
     const ms=Date.now()-start;
     t.ledger.push({stage,ms,status,state:body?.status,model:body?.model,usage:body?.usage,code:body?.error?.code});
     console.log('timing',t.id,stage,ms,status,body?.status);
   }
 };
 let ok=0;
 await Promise.all([0,1,2,3].map(id=>ctx.run({ledger:[],memo:new Map(),id},async()=>{
   const index=Math.floor(id/2);
   const birthDate=['1995-09-18','2002-05-10'][index];
   const situation=([{love:'prefer_single',career:'student'},{love:'dating',career:'employed'}] as const)[id%2];
   const profile={userId:'fixture',name:null,updatedAt:null,birthDate,birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:'solar' as const,gender:index?'female' as const:'male' as const};
   const {input,paidPeriods}=readingSource(profile,2027,situation);
   const periods=paidPeriods();
   expect(periods.previousSeyun?.year).toBe(2026);
   expect(periods.wolun).toHaveLength(12);
   let preview;
   const t=ctx.getStore()!;
   for(const kind of ['preview','paid'] as const){
     let result,valid=false;
     const errors:string[]=[];
     for(let n=0;n<3;n++){
       try{
         result=(await generateReading(kind,kind==='preview'?input:{...input,...periods,preview})).result;
         if(kind==='preview')preview=parsePreview(result);
         valid=true;ok++;break;
       }catch(e){
         errors.push(e instanceof Error ? e.name : 'unknown');
         if(kind==='paid' && t.memo.size===3) break;
       }
     }
     rows.push({index,situation,kind,result,valid,errors,ledger:t.ledger.splice(0)});
     writeFileSync('dec22.json',JSON.stringify(rows));
     console.log('fixture',id,kind,valid);
     if(!valid)break;
   }
 })));
 expect(ok).toBe(8);
},850000);
