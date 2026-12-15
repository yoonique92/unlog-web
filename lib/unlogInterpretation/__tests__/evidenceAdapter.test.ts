import {describe,it,expect} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {getSaju} from "../../saju";
import {calculateSajuWithBoundaryPolicies} from "../../saju/policyAdapter";
import {getTenGodForStem,getTenGodForBranch} from "../../tenGodUtils";
import {analyzeWithFrozenCandidateDAnalysis} from "../../myeongri/strengthCandidateD";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {buildYearlyInterpretationFacts} from "../../yearly/buildYearlyInterpretationFacts";
import {buildYearlyInterpretationSignals} from "../../yearly/buildYearlyInterpretationSignals";
import {buildMonthlyCalendarSlots} from "../../yearly/buildMonthlyCompositeFacts";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import type {YearlyCalculationProfile} from "../../yearly/types";
import type {NormalizedSaju,HiddenStemRole} from "../../saju/types";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {POSITIONS,stemElement,branchElement,stemYinYang,branchYinYang} from "../rules/constraints";
import type {EvidenceInput,EvidenceBundle} from "../types";
import fixture from "./golden-structural-fixture.json";
import {CANONICAL_HIDDEN_STEMS,HIDDEN_ROLES} from "../rules/canonicalIntegrity";
import observedBaseline from "./golden-phase1a-observed-baseline.json";

function original(profile:YearlyCalculationProfile,targetYear:number):EvidenceInput{
 const normalized=calculateSajuWithBoundaryPolicies({birthDate:profile.birthDate,birthHour:profile.birthHour,birthMinute:profile.birthMinute,birthTimeUnknown:profile.birthTimeUnknown,calendar:profile.calendarType,gender:profile.gender,targetYear}).normalized;
 const snapshot=buildYearlyCalculationSnapshot({profile,targetYear});
 const facts=buildYearlyInterpretationFacts({snapshot});
 const s=buildYearlyInterpretationSignals(facts);
 return {normalized,snapshot,facts,signals:[...s.overall,...s.career,...s.money,...s.love,...s.condition]};
}
function syntheticInput(row:typeof fixture.synthetic[number]):EvidenceInput{
 const pillars=Object.fromEntries(row.pillars.map((v,i)=>[POSITIONS[i],{position:POSITIONS[i],stem:v[0],branch:v[1],stemKorean:"",branchKorean:"",stemElement:stemElement(v[0]),branchElement:branchElement(v[1]),stemYinYang:stemYinYang(v[0]),branchYinYang:branchYinYang(v[1])}])) as NormalizedSaju["pillars"];
 const day=pillars.day,dm=day.stem;
 const hiddenStems=row.hidden.flatMap((v,i)=>[...v].map((stem,j)=>({pillar:POSITIONS[i],branch:row.pillars[i][1],stem,element:stemElement(stem),role:(["main","middle","residual"] as HiddenStemRole[])[j]})));
 const makePeriod=(v:string)=>({stem:v[0],branch:v[1],ganzhi:v,stemTenGod:getTenGodForStem(dm,v[0]),branchTenGod:getTenGodForBranch(dm,v[1]),stage12:""});
 // This interval is only a controlled test fixture, never a birth-date-derived assertion.
 const targetDaeun={...makePeriod(row.daeun),startYear:row.targetYear,startAge:20,endAge:29};
 const annual={...makePeriod(row.annual),year:row.targetYear};
 const branch=pillars.month.branch;
 const seasonal:NormalizedSaju["seasonal"]={monthBranch:branch,season:"寅卯辰".includes(branch)?"spring":"巳午未".includes(branch)?"summer":"申酉戌".includes(branch)?"autumn":"winter"};
 const normalized:NormalizedSaju={
  birth:{solarDate:"synthetic",inputDate:"synthetic",calendar:"solar",gender:"female",timezone:"Asia/Seoul",birthTimeUnknown:row.pillars.length===3},
  pillars,dayMaster:{stem:dm,element:day.stemElement,yinYang:day.stemYinYang},hiddenStems,
  tenGods:Object.values(pillars).flatMap(p=>[{pillar:p.position,target:"stem" as const,name:getTenGodForStem(dm,p.stem)},{pillar:p.position,target:"branch" as const,name:getTenGodForBranch(dm,p.branch)}]),
  twelveStages:[],elementDistribution:{wood:0,fire:0,earth:0,metal:0,water:0},
  relations:{combinations:[],clashes:[],punishments:[],harms:[],breaks:[]},relationSals:[],
  daeun:[targetDaeun],daeunMeta:{direction:"forward",startAge:20,startAgePrecise:20},seyun:[annual],wolun:[],seasonal,
 };
 return {normalized,snapshot:{targetYear:row.targetYear,timing:{targetDaeun,annual,monthly:[]}}};
}
function assertSafe(bundle:EvidenceBundle){
 expect(bundle.activeSemanticRuleIds).toEqual([]);
 expect(bundle.structuralRuleIds).toHaveLength(14);
 expect(new Set(bundle.members.map(x=>x.id)).size).toBe(bundle.members.length);
 expect(new Set(bundle.facts.map(x=>x.id)).size).toBe(bundle.facts.length);
 expect(new Set(bundle.relations.map(x=>x.id)).size).toBe(bundle.relations.length);
 const ids=new Set(bundle.members.map(x=>x.id));
 for(const f of bundle.facts)for(const id of f.memberIds)expect(ids.has(id)).toBe(true);
 for(const r of bundle.relations)for(const id of r.candidateMemberIds)expect(ids.has(id)).toBe(true);
 if(bundle.natal.birthTimeUnknown){
  expect(bundle.members.some(m=>m.position==="hour")).toBe(false);
  expect(bundle.strength?.contributions.some(c=>c.source.startsWith("hour."))).toBe(false);
  expect(Object.values(bundle.natal.visibleElements).reduce((a,b)=>a+b,0)).toBe(6);
 }
}
function canonicalObservation(input:EvidenceInput,bundle:EvidenceBundle){
 const n=input.normalized;
 return {pillars:Object.fromEntries(Object.values(n.pillars).map(p=>[p.position,p.stem+p.branch])),dayMaster:n.dayMaster,season:n.seasonal,hiddenStems:n.hiddenStems,tenGods:n.tenGods,annual:input.snapshot.timing.annual,targetDaeun:input.snapshot.timing.targetDaeun,candidateD:analyzeWithFrozenCandidateDAnalysis(n),visibleElements:bundle.natal.visibleElements};
}
describe("Phase 1A Golden Case structural verification",()=>{
 const observations:Record<string,unknown>={},bundles:Record<string,EvidenceBundle>={};
 for(const row of fixture.profiles)it(row.id+" canonical birth profile and bundle",()=>{
  const profile=row.profile as YearlyCalculationProfile;
  const input=original(profile,row.targetYear),bundle=buildEvidenceBundle(input);
  const prior=getSaju(profile.birthDate,String(profile.birthHour),String(profile.birthMinute),profile.calendarType,profile.gender,profile.birthTimeUnknown).normalizedSaju;
  const expectedD=analyzeWithFrozenCandidateDAnalysis(prior);
  observations[row.id]=canonicalObservation(input,bundle);bundles[row.id]=bundle;
  // Emit actual original-engine observations even if a later assertion fails.
  console.log("PHASE1A_CANONICAL "+JSON.stringify({id:row.id,result:observations[row.id]}));
  expect(bundle.strength).toEqual(expectedD);
  expect(bundle.temporal.annual).toEqual(input.snapshot.timing.annual);
  expect(bundle.temporal.targetDaeun).toEqual(input.snapshot.timing.targetDaeun);
  expect(bundle.invalidEvidence).toEqual([]);
  expect(bundle.missingEvidence).toEqual([]);
  expect(buildEvidenceBundle(input)).toEqual(bundle);
  assertSafe(bundle);
  const observed=observedBaseline.profiles[row.id as keyof typeof observedBaseline.profiles];
  const e=row.expected??observed;
  if(e){
   expect(Object.values(prior.pillars).map(p=>p.stem+p.branch)).toEqual(e.pillars);
   expect(bundle.temporal.annual?.ganzhi).toBe(e.annual);
   expect(bundle.temporal.targetDaeun?.ganzhi).toBe(e.daeun);
   expect(bundle.temporal.targetDaeun?.startYear).toBe(e.startYear);
   expect(bundle.strength?.score).toBe(e.score);
   expect(bundle.strength?.level).toBe(e.level);
   expect(bundle.strength?.totals.monthCommand).toBeCloseTo(e.monthCommand,10);
   expect(bundle.strength?.totals.roots).toBeCloseTo(e.roots,10);
   if(observed){
    expect([bundle.temporal.annual?.stemTenGod,bundle.temporal.annual?.branchTenGod]).toEqual(observed.annualTenGods);
    expect([bundle.temporal.targetDaeun?.stemTenGod,bundle.temporal.targetDaeun?.branchTenGod]).toEqual(observed.daeunTenGods);
   }
  }
  console.log("PHASE1A_BUNDLE "+JSON.stringify({id:row.id,members:bundle.members.length,facts:bundle.facts.length,relations:bundle.relations.length,ambiguous:bundle.ambiguousEvidence,linkedAliases:bundle.sourceSignalAliases.filter(x=>x.status==="linked").length,strength:bundle.strength?.score,missing:bundle.missingEvidence,invalid:bundle.invalidEvidence}));
 });
 for(const row of fixture.synthetic)it(row.id+" controlled source-function fixture",()=>{
  const input=syntheticInput(row),bundle=buildEvidenceBundle(input);
  bundles[row.id]=bundle;
  // Preserve all original direct D observations, even where the historical
  // controlled fixtures used a noncanonical order of hidden-stem roles.
  const direct=analyzeWithFrozenCandidateDAnalysis(input.normalized);
  expect(direct.score).toBe(row.score);
  expect(direct.level).toBe(row.level);
  expect(direct.totals.roots).toBeCloseTo(row.roots,10);
  expect(direct.totals.monthCommand).toBeCloseTo(row.monthCommand,10);
  const noncanonicalIds=["S03","S04","S09","S10","S11","S12"];
  if(noncanonicalIds.includes(row.id)){
   expect(bundle.strength).toBeNull();
   expect(bundle.invalidEvidence.some(e=>e.code==="noncanonical_hidden_stem")).toBe(true);
   expect(bundle.limitations).toContain("incomplete_hidden_stems_no_confirmed_strength");
   const repaired=structuredClone(input);
   repaired.normalized.hiddenStems=Object.values(repaired.normalized.pillars).flatMap(p=>HIDDEN_ROLES.flatMap(role=>{
    const stem=CANONICAL_HIDDEN_STEMS[p.branch][role];
    return stem?[{pillar:p.position,branch:p.branch,stem,element:stemElement(stem),role}]:[];
   }));
   const valid=buildEvidenceBundle(repaired);
   expect(valid.strength).toEqual(analyzeWithFrozenCandidateDAnalysis(repaired.normalized));
   expect(valid.invalidEvidence).toEqual([]);expect(valid.missingEvidence).toEqual([]);
   expect(buildEvidenceBundle(repaired)).toEqual(valid);assertSafe(valid);
   for(const m of bundle.members.filter(m=>m.kind==="hidden")){
    const p=input.normalized.pillars[m.position!];
    expect(m.symbol).toBe(CANONICAL_HIDDEN_STEMS[p!.branch][m.role!]);
   }
   if(bundle.natal.birthTimeUnknown)expect(bundle.members.some(m=>m.position==="hour")).toBe(false);
  }else{
   expect(bundle.strength).toEqual(direct);
   expect(bundle.invalidEvidence).toEqual([]);
   expect(bundle.missingEvidence).toEqual([]);
   assertSafe(bundle);
  }
  expect(Object.values(bundle.natal.visibleElements)).toEqual(row.elements);
  expect(buildEvidenceBundle(input)).toEqual(bundle);
  if(row.id==="S10"||row.id==="S11"){
   const name=row.id==="S10"?"삼합":"방합";
   const g=bundle.relations.find(r=>r.name===name&&r.status==="ambiguous_membership");
   expect(g?.candidateMemberIds).toContain("annual.branch");
   expect(g?.confirmedMemberIds).toEqual([]);
  }
 });
 it("N01 invalid ganji does not become a peer fact",()=>{
  const input=syntheticInput(fixture.synthetic[0]);
  input.snapshot.timing.annual={...input.snapshot.timing.annual,stem:"X",branch:"X",ganzhi:"XX",stemTenGod:"비견",branchTenGod:"비견"};
  input.normalized.seyun=[input.snapshot.timing.annual];
  const b=buildEvidenceBundle(input);
  expect(b.temporal.annual).toBeNull();
  expect(b.members.some(m=>m.scope==="annual")).toBe(false);
  expect(b.invalidEvidence.some(x=>x.code==="invalid_or_mismatched_target_annual")).toBe(true);
 });
 it("N02 missing annual: no invented evidence",()=>{
  const i=syntheticInput(fixture.synthetic[0]);i.normalized.seyun=[];
  const b=buildEvidenceBundle(i);
  expect(b.temporal.annual).toBeNull();expect(b.missingEvidence.some(x=>x.code==="missing_target_annual")).toBe(true);
 });
 it("N03 missing and overlapping daeun: no invented choice",()=>{
  const i=syntheticInput(fixture.synthetic[0]),d=i.normalized.daeun[0];
  i.normalized.daeun=[];expect(buildEvidenceBundle(i).temporal.targetDaeun).toBeNull();
  i.normalized.daeun=[d,{...d,startYear:d.startYear-3}];
  const b=buildEvidenceBundle(i);expect(b.temporal.targetDaeun).toBeNull();expect(b.ambiguousEvidence.some(x=>x.code==="overlapping_target_daeun")).toBe(true);
 });
 it("N04 original January calendar convention remains intact",()=>{
  const row=fixture.profiles[0],p=row.profile as YearlyCalculationProfile;
  const jan=buildMonthlyCalendarSlots(p,2027)[0];
  expect(jan.displayMonth).toBe(1);expect(jan.seasonalYear).toBe(2026);expect(jan.seasonalOrdinal).toBe(12);
 });
 it("N05 auxiliary-only input cannot create a core annual fact",()=>{
  const i=syntheticInput(fixture.synthetic[0]);i.normalized.seyun=[];
  i.signals=[{id:"annual-stage-yang",section:"overall",kind:"theme",theme:"x",priority:90,evidence:[{source:"annual_stage",value:"양",valueId:"yang"}]}];
  const b=buildEvidenceBundle(i);
  expect(b.sourceSignalAliases[0].status).toBe("not_in_phase_1a");
  expect(b.facts.some(f=>f.id.startsWith("annual."))).toBe(false);
  expect(b.activeSemanticRuleIds).toEqual([]);
 });
 it("N06 49 context combinations are ignored; same source aliases are linked once",()=>{
  const row=fixture.profiles[0],i=original(row.profile as YearlyCalculationProfile,row.targetYear),b=buildEvidenceBundle(i);
  for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
   const withContext={...i,love:love.key,career:career.key};
   expect(buildEvidenceBundle(withContext)).toEqual(b);
  }
  const fact=b.facts.filter(f=>f.id==="annual.stem.tenGod");
  expect(fact).toHaveLength(1);
  expect(fact[0].sourceSignalIds).toEqual(expect.arrayContaining(["annual-stem-jeongjae","love-annual-stem-jeongjae","money-annual-stem-jeongjae","career-annual-stem-jeongjae","condition-annual-stem-jeongjae"]));
  expect(buildEvidenceBundle({...i,signals:[...i.signals!,...i.signals!]})).toEqual(b);
 });
 it("unknown-hour raw distributions, relations, hidden and pillar cannot leak",()=>{
  const i=syntheticInput(fixture.synthetic[11]),clean=buildEvidenceBundle(i),other=syntheticInput(fixture.synthetic[0]).normalized;
  i.normalized.pillars.hour=other.pillars.hour;i.normalized.hiddenStems.push(...other.hiddenStems.filter(h=>h.pillar==="hour"));i.normalized.tenGods.push(...other.tenGods.filter(t=>t.pillar==="hour"));
  i.normalized.elementDistribution={wood:9,fire:9,earth:9,metal:9,water:9};
  i.normalized.relations.harms.push({kind:"harm",source:"branch",pillars:["hour"],symbols:["午"],description:"poison"});
  expect(buildEvidenceBundle(i)).toEqual(clean);
 });
 it("daeun interval endpoints use target year, never currentDaeun",()=>{
  const i=syntheticInput(fixture.synthetic[0]),d=i.normalized.daeun[0];
  i.normalized.currentDaeun={...d,startYear:d.startYear-10};
  expect(buildEvidenceBundle(i).temporal.targetDaeun).toEqual(d);
  i.snapshot.targetYear=d.startYear+9;i.snapshot.timing.annual={...i.snapshot.timing.annual,year:i.snapshot.targetYear};i.normalized.seyun=[i.snapshot.timing.annual];
  expect(buildEvidenceBundle(i).temporal.targetDaeun).toEqual(d);
  i.snapshot.targetYear++;expect(buildEvidenceBundle(i).temporal.targetDaeun).toBeNull();
 });
 it("rejects a valid ganji with forged ten-god labels",()=>{
  const i=syntheticInput(fixture.synthetic[0]);
  i.snapshot.timing.annual={...i.snapshot.timing.annual,stemTenGod:"비견"};
  i.normalized.seyun=[i.snapshot.timing.annual];
  const b=buildEvidenceBundle(i);
  expect(b.temporal.annual).toBeNull();
  expect(b.facts.some(f=>f.id.startsWith("annual."))).toBe(false);
  expect(b.invalidEvidence.some(x=>x.code==="inconsistent_transit_ten_god")).toBe(true);
 });
 it("root, exposure, element and pair origin evidence remain structural",()=>{
  const b=buildEvidenceBundle(syntheticInput(fixture.synthetic[0]));
  expect(b.rootMatches).toContainEqual(expect.objectContaining({kind:"same_stem_root",memberIds:["natal.day.stem","natal.year.hidden.middle:壬"]}));
  expect(b.rootMatches).toContainEqual(expect.objectContaining({kind:"same_element_support",memberIds:["natal.day.stem","natal.day.hidden.main:癸"]}));
  expect(b.exposureMatches).toContainEqual(expect.objectContaining({kind:"exact_stem_exposure",memberIds:["natal.year.stem","natal.year.hidden.main:庚"]}));
  expect(b.elementEdges).toContainEqual(expect.objectContaining({from:"natal.day.stem",to:"annual.stem",effect:"wealth"}));
  expect(b.facts.find(f=>f.id==="annual.stem.tenGod")?.sourceField).toBe("snapshot.timing.annual.stemTenGod");
  const d=buildEvidenceBundle(syntheticInput(fixture.synthetic[11]));
  const pair=d.relations.filter(r=>r.candidateMemberIds.includes("annual.branch")&&r.candidateMemberIds.includes("natal.month.branch")&&["충","형"].includes(r.name));
  expect(pair).toHaveLength(2);expect(new Set(pair.map(r=>r.pairOrGroupOriginId)).size).toBe(1);
 });
 it("exports observed bundles and baseline observations without semantic answers",()=>{
  expect(Object.keys(observations)).toHaveLength(9);
  expect(Object.keys(bundles)).toHaveLength(21);
  if(process.env.UNLOG_PHASE1A_REPORT_DIR){
   const dir=process.env.UNLOG_PHASE1A_REPORT_DIR;mkdirSync(dir,{recursive:true});
   writeFileSync(dir+"/canonical-observations.json",JSON.stringify(observations,null,2));
   writeFileSync(dir+"/evidence-bundles.json",JSON.stringify(bundles,null,2));
  }
 });
});
