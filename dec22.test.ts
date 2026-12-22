// @vitest-environment node
import {it,vi,expect} from 'vitest';
import {writeFileSync} from 'node:fs';
import {generateReading,parsePreview,yearlyReader} from './lib/stones/yearlyReadingAI';
import {readingSource} from './lib/stones/yearlyReadingInput';
const cache = vi.hoisted(()=>({preview:null as unknown,paid:null as unknown}));
vi.mock('./lib/db/repositories/yearlyReadingRepository',()=>({
 savedReading:async (_key:unknown,kind:'preview'|'paid',parse:(r:unknown)=>unknown)=>parse(cache[kind])
}));
it('tests only four synthetic pairs; no production storage',async()=>{
 const rows:object[]=[];
 const original=globalThis.fetch;
 let calls=0;
 let usage:unknown, status:number|undefined,model:unknown,code:unknown;
 globalThis.fetch=async (url,init)=>{
   if(++calls>8 || String(url)!=='https://api.openai.com/v1/responses') throw Error('policy');
   const response=await original(url,init);
   status=response.status;
   const body=await response.clone().json();
   model=body.model; usage=body.usage;code=body.error?.code;
   return response;
 };
 let ok=0;
 for(const [index,birthDate] of ['1995-09-18','2002-05-10'].entries()){
 for(const situation of [{love:'prefer_single',career:'student'},{love:'dating',career:'employed'}] as const){
   const profile={userId:'fixture',name:null,updatedAt:null,birthDate,birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:'solar' as const,gender:index?'female' as const:'male' as const};
   const {input,paidPeriods}=readingSource(profile,2027,situation);
   const periods=paidPeriods();
   expect(periods.previousSeyun?.year).toBe(2026);
   expect(periods.wolun).toHaveLength(12);
   const reader=yearlyReader('fixture',2027,situation,profile);
   for(const kind of ['preview','paid'] as const){
     usage=status=model=code=undefined;
     let result,valid=false;
     try{
       result=(await generateReading(kind,kind==='preview'?input:{...input,...periods,preview:cache.preview})).result;
       cache[kind]=result;
       if(kind==='preview')parsePreview(result);
       else await reader.readPaid();
       valid=true;ok++;
     }catch{ /* no server error text or keys in logs */ }
     rows.push({index,situation,kind,status,model,usage,code,result,valid});
     writeFileSync('dec22.json',JSON.stringify(rows));
     console.log('fixture',index,situation.career,kind,status,valid);
     if(!result) break;
   }
 }}
 expect(ok).toBe(8);
},850000);
