import {describe,it,expect} from "vitest";
import {writeFileSync,readFileSync} from "node:fs";
import {validateFortuneVoice} from "../fortuneCopy/voiceValidation";
import {buildYearlyResultReviewFree,buildYearlyResultReviewPaid,type YearlyResultReviewInput} from "./buildYearlyResultReview";
import {buildYearlyCalculationSnapshot} from "./buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "./buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "./buildYearlyInterpretationSignals";
import {buildMonthlyCompositeFacts} from "./buildMonthlyCompositeFacts";
import {buildMonthlyCompositeSignals} from "./buildMonthlyCompositeSignals";
import {buildYearlyPreviewEvidence} from "./buildYearlyPreviewEvidence";
import {selectSocialStudyEvidence} from "./yearlySocialStudyEvidence";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../yearlyReadingContext";
const input:YearlyResultReviewInput={profile:{birthDate:"2000-01-15",birthHour:13,birthMinute:0,birthTimeUnknown:false,calendarType:"solar",gender:"female"},targetYear:2027,love:"married",career:"career_transition"};
const profiles=[input.profile,{...input.profile,birthDate:"1991-06-22"},{...input.profile,birthDate:"1995-09-18",gender:"male" as const},{...input.profile,birthDate:"2001-01-15",birthTimeUnknown:true,birthHour:12},{...input.profile,birthDate:"1985-07-06",calendarType:"lunar" as const}];
const mode=process.env.UNLOG_POLICY_MODE??"candidate";
const file=process.env.UNLOG_POLICY_REPORT;
const forbidden=/겠네요[.!?]?|겠죠[.!?]?|것 같네요|활용할 여지가|확인해 볼 여지가|움직임이 두드러|다음 선택의 현실성|생활 기반에 무게를 두다|함께 지킬 일상의 균형|일과 생활의 질서를 잡다|오래 이어갈 일의 기준|새로운 흐름을 만들어 가다/u;
function generate(i:YearlyResultReviewInput){
 const snapshot=buildYearlyCalculationSnapshot({profile:i.profile,targetYear:i.targetYear}),facts=buildYearlyInterpretationFacts({snapshot}),signals=buildYearlyInterpretationSignals(facts),months=buildMonthlyCompositeFacts(i.profile,i.targetYear),monthlySignals=buildMonthlyCompositeSignals(months);
 const preview=buildYearlyPreviewEvidence(i.profile,snapshot,signals.overall),extra=selectSocialStudyEvidence(preview,snapshot,months,monthlySignals);
 const free=buildYearlyResultReviewFree(i),paid=buildYearlyResultReviewPaid(i);
 return {input:i,free,paid,evidence:{preview,extra,signals,monthlySignals}};
}
describe("reading policy output review",()=>{
 it("exports five full examples and compares deterministic selected evidence and length",()=>{
 const cases=[input,{...input,profile:profiles[1]},{...input,profile:profiles[2],career:"freelance_self_employed" as const,love:"new_connection" as const},{...input,profile:profiles[3],career:"student" as const,love:"prefer_single" as const},{...input,profile:profiles[4],career:"homemaker" as const}];
 const examples=cases.map(generate);
 const rows=[];const issues:Record<string,number>={};const samples:Record<string,string>={};let minRatio=Infinity,maxRatio=0;
 for(const profile of profiles)for(const targetYear of [2025,2026,2027,2028,2029,2030])for(let j=0;j<7;j++){
 const i={...input,profile,targetYear,love:LOVE_SITUATIONS[j].key,career:CAREER_SITUATIONS[j].key};const a=generate(i);
 const copies=[a.free,...a.paid.sections.map(s=>s.copy!),...a.paid.monthly];
 const row={key:JSON.stringify(i),ids:copies.map(c=>c.sourceSignalIds),lengths:copies.map(c=>c.body.length),headlines:copies.map(c=>c.headline),bodies:copies.map(c=>c.body)};
 rows.push(row);
 if(mode!=="baseline")for(const [n,c] of copies.entries()){
  const contentKind=n>=7?"monthly_body":"yearly_section";
  const texts=[c.headline,c.body,...("tip" in c?[c.tip]:[])];
  for(const t of texts){expect(t,JSON.stringify({i,n})).not.toMatch(forbidden);expect(t).not.toMatch(/일간|십성|식신|편관|비겁|용신|신강|신약|합충형파해/);}
  for(const [index,t] of texts.entries())for(const v of validateFortuneVoice(t,{contentKind:index===0&&n>=7?"monthly_headline":index===2?"tip":contentKind,checkParagraphTone:index===1,checkAbstractLanguage:index===1})){
   issues[v.code]=(issues[v.code]??0)+1;samples[v.code]??=t;
   expect(["speculative_ending","deterministic_event","strong_directive","connective_goyo"].includes(v.code),JSON.stringify({i,n,v,t})).toBe(false);
  }
 }
 }
 if(mode==="baseline"&&file)writeFileSync(file,JSON.stringify({rows,examples},null,2));
 else if(file){
 const old=JSON.parse(readFileSync(file,"utf8"));expect(rows.length).toBe(old.rows.length);
 for(let i=0;i<rows.length;i++){const a=old.rows[i],b=rows[i];expect(b.key).toBe(a.key);expect(b.ids).toEqual(a.ids);for(let j=1;j<b.lengths.length;j++){const ratio=b.lengths[j]/a.lengths[j];minRatio=Math.min(minRatio,ratio);maxRatio=Math.max(maxRatio,ratio);}}
 for(let i=0;i<examples.length;i++)expect(examples[i].evidence).toEqual(old.examples[i].evidence);
 writeFileSync(file+".candidate.json",JSON.stringify({rows,examples,issues,samples,minRatio,maxRatio},null,2));
 }
 console.log("READING POLICY MATRIX",JSON.stringify({mode,count:rows.length,outputs:rows.length*19,issues,samples,minRatio,maxRatio}));
 console.log("READING POLICY EXAMPLES",JSON.stringify(examples.map(a=>({input:a.input,free:a.free,paid:a.paid,basis:{pillars:a.evidence.preview.pillars,annual:a.evidence.preview.annual,daeun:a.evidence.preview.daeun,strength:a.evidence.preview.strength,counts:a.evidence.preview.counts,social:a.evidence.extra.social,study:a.evidence.extra.study}}))));
 });
});
