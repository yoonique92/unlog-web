import { familyOf, type Family, type PreviewEvidence } from "./buildYearlyPreviewEvidence";
import type { MonthlyCompositeFacts, MonthlyCompositeSignals, YearlyCalculationSnapshot } from "./types";

type SocialMode = "network" | "boundaries" | "exchange" | "mentors" | "continuity";
type StudyMode = "practice" | "depth" | "structure" | "explore" | "pace";
const families=(p:{stemTenGod:string;branchTenGod:string}|null)=>p?[familyOf(p.stemTenGod),familyOf(p.branchTenGod)].filter(Boolean):[];
const ties=(x:PreviewEvidence["transits"][number])=>x.memberKeys.some(k=>k==="natal.year"||k==="natal.month");
const friction=(kind:string)=>kind!=="combination";
// Editorial prioritization only. No new canonical rule, strength score, or event forecast.
export function selectSocialStudyEvidence(e:PreviewEvidence,snapshot:YearlyCalculationSnapshot,months:MonthlyCompositeFacts[],signals:MonthlyCompositeSignals){
 const annual=e.annualFamilies, long=e.daeunFamilies;
 const has=(f:Family)=>annual.includes(f);
 const supported=(f:Family)=>e.counts[f]>0||e.monthFamily===f||e.activeHidden.some(h=>h.family===f)||long.includes(f);
 const relevant=e.transits.filter(ties);
 const socialTension=relevant.some(t=>friction(t.kind));
 const socialContact=relevant.some(t=>t.kind==="combination");
 const existingSocialTension=e.natalRelations.some(t=>ties(t)&&friction(t.kind));
 const weak=e.strength.level==="weak"||e.strength.level==="very_weak";
 const capacity=weak&&(has("wealth")||has("officer")||has("output"))||e.annualDaeunTension;
 const expanding=e.phase==="emerging"||e.phase==="expanding"||e.phase==="peaking";
 const slow=e.phase==="contracting"||e.phase==="resetting";
 const resource=has("resource")||long.includes("resource")&&supported("resource");
 const practice=has("output")||long.includes("output")&&supported("output");
 const noblePositions=(["year","month","day","hour"] as const).filter(p=>e.pillars.some(x=>x.position===p)&&snapshot.natal.sals[p].sals.some(s=>s.id==="cheon_eul_gwiin"));
 const mentorContact=relevant.some(t=>t.kind==="combination"&&noblePositions.some(p=>t.memberKeys.includes("natal."+p)));
 const social:SocialMode=socialTension&&(has("peer")||has("officer")||existingSocialTension)||capacity&&has("officer")?"boundaries":has("peer")&&has("wealth")||has("wealth")&&supported("peer")?"exchange":resource&&(has("resource")||mentorContact)&&supported("resource")?"mentors":(has("peer")||has("output")||socialContact)&&expanding?"network":"continuity";
 const study:StudyMode=capacity&&slow?"pace":resource&&practice?"practice":has("officer")&&(resource||supported("resource"))?"structure":resource&&(slow||supported("resource")&&!expanding)?"depth":practice?"practice":resource||expanding&&has("peer")?"explore":capacity?"pace":"structure";
 const socialFamilies:Record<SocialMode,Family[]>={network:["peer","output"],boundaries:["officer","peer"],exchange:["wealth","peer"],mentors:["resource","officer"],continuity:["peer","resource"]};
 const studyFamilies:Record<StudyMode,Family[]>={practice:["output","resource"],depth:["resource"],structure:["officer","resource"],explore:["resource","output"],pace:["resource","officer"]};
 function window(mode:"social"|"study",focus:Family[]){
  // January is the previous seasonal year, so avoid presenting it as a
  // reinforcement of the selected annual theme. Match actual monthly families
  // and canonical interactions; not a ranking of lucky or unlucky months.
  const options=months.filter(m=>m.calendar.seasonalYear===e.year).flatMap(m=>{
   const mf=families(m.monthly.period);
   const matches=mf.filter(f=>focus.includes(f));
   if(!matches.length)return [];
   const natal=m.interactions.natalMonthly.filter(t=>t.members.some(v=>v.layer==="natal"&&(v.pillarPosition==="year"||v.pillarPosition==="month")));
   const background=[...m.interactions.annualMonthly,...m.interactions.daeunMonthly,...m.interactions.annualDaeunMonthly];
   const relevantRelations=mode==="social"?natal:[...natal,...background];
   const contact=relevantRelations.filter(t=>t.kind==="combination");
   const tension=relevantRelations.filter(t=>friction(t.kind));
   const shared=matches.some(f=>annual.includes(f)||long.includes(f));
   if(!shared||!contact.length&&!tension.length)return [];
   const kind=tension.length?"adjustment":"connection";
   const ids=signals.months.find(x=>x.displayMonth===m.calendar.displayMonth)?.signals.filter(s=>s.evidence.some(v=>v.source==="canonical_relation"&&[...contact,...tension].some(t=>t.id===v.valueId))||s.source==="monthly_core"&&(s.id.includes("-stem-")||s.id.includes("-branch-"))).map(s=>s.id)??[];
   if(!ids.length)return [];
   return [{month:m.calendar.displayMonth,period:m.monthly.period,seasonalYear:m.calendar.seasonalYear,kind,matchingFamilies:matches,relations:[...contact,...tension],sourceSignalIds:ids,priority:Number(matches.some(f=>annual.includes(f)))*2+Number(contact.length>0&&tension.length>0)}];
  });
  return options.sort((a,b)=>b.priority-a.priority||a.month-b.month)[0]??null;
 }
 return {social,study,capacity,weak,expanding,slow,resource,practice,socialContact,socialTension,existingSocialTension,noblePositions,mentorContact,socialWindow:window("social",socialFamilies[social]),studyWindow:window("study",studyFamilies[study]),annualFamilies:annual,longFamilies:long,monthFamily:e.monthFamily,counts:e.counts,phase:e.phase,strength:e.strength,visibleElements:e.visibleElements,season:e.season,pillars:e.pillars,dayMaster:e.dayMaster,hidden:e.hidden,activeHidden:e.activeHidden,tenGods:e.tenGods,natalRelations:e.natalRelations,annual:e.annual,daeun:e.daeun,transits:e.transits,sourceSignalIds:e.sourceSignalIds};
}
export type SocialStudyEvidence=ReturnType<typeof selectSocialStudyEvidence>;
