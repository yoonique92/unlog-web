import {describe,it,expect} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {validateInterpretation} from "../interpretationValidation";
import {TRIAL_RULE_IDS,type InterpretationResult,type CompositeRuleId} from "../interpretationTypes";
import {EvidenceIndex,carrier} from "../interpretationEvidence";
import {selectPrimary} from "../themeSelector";
import {resolveConflicts} from "../conflictResolver";
import type {EvidenceBundle,EvidenceInput} from "../types";
import {fixture,original,syntheticInput,canonicalSynthetic} from "./phase1bFixtures";
import type {YearlyCalculationProfile} from "../../yearly/types";
import {LOVE_SITUATIONS,CAREER_SITUATIONS} from "../../yearlyReadingContext";
import {buildMonthlyCalendarSlots} from "../../yearly/buildMonthlyCompositeFacts";
import acceptance from "./phase1bAcceptance.json";

const outputs:Record<string,InterpretationResult>={};
const save=(name:string,v:unknown)=>{const dir=process.env.UNLOG_PHASE1B_REPORT_DIR;if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/"+name+".json",JSON.stringify(v,null,2));}};
const input=(i=0)=>{const row=fixture.profiles[i];return original(row.profile as YearlyCalculationProfile,row.targetYear);};
function checked(b:EvidenceBundle){
 const original=JSON.stringify(b),r=interpretEvidence(b);
 expect(JSON.stringify(b)).toBe(original);
 expect(validateInterpretation(b,r)).toEqual([]);
 expect(interpretEvidence(structuredClone(b))).toEqual(r);
 expect(r.appliedRuleIds.every(id=>TRIAL_RULE_IDS.includes(id))).toBe(true);
 expect(b.activeSemanticRuleIds).toEqual([]);
 expect(r.verification.expertVerified).toBe(false);
 expect(r.verification.predictionValidated).toBe(false);
 expect(r).not.toHaveProperty("headline");expect(r).not.toHaveProperty("body");
 expect(r.findings.every(f=>f.interpretation.effect==="not_determined")).toBe(true);
 expect(r.findings.every(f=>f.paths.every(p=>p.annualAnchorIds.length>0))).toBe(true);
 return r;
}
interface Contract {required?:string[];forbidden?:string[];paths?:string[][][]|unknown;forbiddenPaths?:unknown;ambiguous?:string}
// JSON tuples are arrays, explicitly validate their shape before matching.
function matches(r:InterpretationResult,entry:unknown){
 if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=="string"||!Array.isArray(entry[1]))throw Error("invalid acceptance path");
 return r.findings.some(f=>f.id===entry[0]&&f.paths.some(p=>JSON.stringify(p.memberIds)===JSON.stringify(entry[1])));
}
function contract(r:InterpretationResult,c:Contract){
 for(const id of c.required??[])expect(r.appliedRuleIds).toContain(id);
 for(const id of c.forbidden??[])expect(r.appliedRuleIds).not.toContain(id);
 if(Array.isArray(c.paths))for(const p of c.paths)expect(matches(r,p)).toBe(true);
 if(Array.isArray(c.forbiddenPaths))for(const p of c.forbiddenPaths)expect(matches(r,p)).toBe(false);
 if(c.ambiguous){const g=r.temporal.relationGroups.find(g=>g.names.includes(c.ambiguous!)&&g.status==="unresolved");expect(g).toBeDefined();expect(g?.confirmedMemberIds).toEqual([]);}
}
describe("Phase 1B predeclared Golden Case acceptance",()=>{
 for(const row of fixture.profiles)it(row.id+" actual Canonical interpretation",()=>{
  const b=buildEvidenceBundle(original(row.profile as YearlyCalculationProfile,row.targetYear)),r=checked(b);outputs[row.id]=r;
  if(row.id in acceptance.profiles)contract(r,acceptance.profiles[row.id as keyof typeof acceptance.profiles]);
  expect(r.natal.strength).toEqual(b.strength);expect(r.natal.season).toEqual(b.natal.season);
  expect(r.temporal.annual).toEqual(b.temporal.annual);expect(r.temporal.daeun).toEqual(b.temporal.targetDaeun);
  if(row.profile.birthTimeUnknown){expect(r.natal.members.some(m=>m.position==="hour")).toBe(false);expect(r.findings.every(f=>f.status==="limited")).toBe(true);}
 });
 for(const row of fixture.synthetic)it(row.id+" Canonical role-corrected controlled interpretation",()=>{
  const b=buildEvidenceBundle(canonicalSynthetic(row)),r=checked(b);outputs[row.id]=r;
  expect(b.invalidEvidence).toEqual([]);expect(b.missingEvidence).toEqual([]);
  if(row.id in acceptance.synthetic)contract(r,acceptance.synthetic[row.id as keyof typeof acceptance.synthetic]);
  if(["very_weak","very_strong"].includes(b.strength!.level))expect(r.findings.every(f=>f.status==="limited")).toBe(true);
 });
 for(const row of fixture.synthetic.filter(r=>acceptance.malformed.includes(r.id)))it(row.id+" original malformed role input cannot activate semantic finding",()=>{
  const b=buildEvidenceBundle(syntheticInput(row)),r=checked(b);outputs[row.id+"-invalid"]=r;
  expect(b.strength).toBeNull();expect(r.findings).toEqual([]);expect(r.primary.status).toBe("no_supported_finding");
 });
 it("A C E have different actual role paths, not merely different labels",()=>{
  const a=outputs.A,c=outputs.C,e=outputs.E;
  expect([a.natal.strength?.score,c.natal.strength?.score,e.natal.strength?.score]).toEqual([26,57,35]);
  expect(a.temporal.annual?.ganzhi).toBe(c.temporal.annual?.ganzhi);expect(c.temporal.annual?.ganzhi).toBe(e.temporal.annual?.ganzhi);
  expect(a.findings.find(f=>f.id==="R16")?.paths.some(p=>p.memberIds.includes("daeun.stem"))).toBe(true);
  expect(e.findings.find(f=>f.id==="R16")?.paths.some(p=>p.memberIds.includes("daeun.stem")&&p.edges.some(x=>x.from==="daeun.stem"&&x.to==="natal.day.stem"))).toBe(false);
  expect(c.findings.find(f=>f.id==="R18")?.paths.some(p=>p.memberIds.includes("daeun.stem"))).toBe(true);
  expect(e.findings.find(f=>f.id==="R18")?.paths.some(p=>p.memberIds.includes("daeun.branch"))).toBe(true);
  expect(a.coexistence.length).toBeGreaterThan(0);
  expect(a.temporal.relationGroups.some(g=>g.names.includes("충")&&g.names.includes("형"))).toBe(true);
 });
 it("S01 and S02 positional swap preserves counts but changes month and support context",()=>{
  expect(outputs.S01.natal.visibleElements).toEqual(outputs.S02.natal.visibleElements);
  expect(outputs.S01.natal.season?.monthBranch).not.toBe(outputs.S02.natal.season?.monthBranch);
  expect(outputs.S01.natal.strength?.score).not.toBe(outputs.S02.natal.strength?.score);
 });
 it("R09 refuses invalid natal/strength, R24 cannot turn missing annual into advice",()=>{
  const i=input();i.normalized.seyun=[];const r=checked(buildEvidenceBundle(i));
  outputs.N02=r;expect(r.findings).toEqual([]);expect(r.primary.status).toBe("no_supported_finding");expect(r.appliedRuleIds).not.toContain("R24");
  const j=input();j.normalized.seasonal.season="summer";const s=checked(buildEvidenceBundle(j));
  expect(s.natal.strength).toBeNull();expect(s.appliedRuleIds).not.toContain("R09");expect(s.findings).toEqual([]);
 });
 it("N01 invalid annual does not become peer or any annual finding",()=>{
  const i=syntheticInput(fixture.synthetic[0]);i.snapshot.timing.annual={...i.snapshot.timing.annual,stem:"X",branch:"X",ganzhi:"XX",stemTenGod:"비견",branchTenGod:"비견"};i.normalized.seyun=[i.snapshot.timing.annual];
  const r=checked(buildEvidenceBundle(i));outputs.N01=r;expect(r.findings).toEqual([]);expect(r.primary.status).toBe("no_supported_finding");
 });
 it("N03 missing or overlapping daeun never substitutes current daeun",()=>{
  const i=input(),d=i.normalized.daeun.find(d=>d.ganzhi===i.snapshot.timing.targetDaeun?.ganzhi)!;i.normalized.daeun=[];i.facts=undefined;i.signals=undefined;
  const r=checked(buildEvidenceBundle(i));outputs["N03-missing"]=r;expect(r.temporal.daeun).toBeNull();expect(r.findings.every(f=>f.status==="limited")).toBe(true);expect(r.primary.status).not.toBe("selected");
  i.normalized.daeun=[d,{...d,startYear:d.startYear-3}];const s=checked(buildEvidenceBundle(i));outputs["N03-overlap"]=s;
  expect(s.temporal.daeun).toBeNull();expect(s.findings.every(f=>f.status==="limited")).toBe(true);
 });
 it("N04 original January boundary remains intact and annual interpretation uses target year",()=>{
  const row=fixture.profiles[0],jan=buildMonthlyCalendarSlots(row.profile as YearlyCalculationProfile,2027)[0];expect(jan.seasonalYear).toBe(2026);expect(jan.displayMonth).toBe(1);
  outputs.N04=checked(buildEvidenceBundle(input()));expect(outputs.N04.targetYear).toBe(2027);
 });
 it("N05 auxiliary-only input cannot create annual findings",()=>{
  const i=syntheticInput(fixture.synthetic[0]);i.normalized.seyun=[];i.signals=[{id:"annual-stage-yang",section:"overall",kind:"theme",theme:"x",priority:90,evidence:[{source:"annual_stage",value:"양",valueId:"yang"}]}];
  const r=checked(buildEvidenceBundle(i));outputs.N05=r;expect(r.primary.status).toBe("no_supported_finding");expect(r.findings).toEqual([]);
 });
 it("N06 aliases cannot increase evidence or change interpretation",()=>{
  const i=input(),b=buildEvidenceBundle(i),r=checked(b),duplicate=buildEvidenceBundle({...i,signals:[...i.signals!,...i.signals!]});
  expect(interpretEvidence(duplicate)).toEqual(r);
  const bare=buildEvidenceBundle({...i,signals:[]});expect(interpretEvidence(bare)).toEqual(r);
  outputs.N06=r;
 });
 it("missing middle suppresses all semantic findings rather than interpreting raw 21",()=>{
  const i=input();i.normalized.hiddenStems=i.normalized.hiddenStems.filter(h=>!(h.pillar==="day"&&h.role==="middle"));
  const r=checked(buildEvidenceBundle(i));expect(r.natal.strength).toBeNull();expect(r.findings).toEqual([]);expect(r.primary.status).toBe("no_supported_finding");
 });
 it("R16 R17 R18 R25 require actual edges; absent edge cannot promote hidden support",()=>{
  const b=buildEvidenceBundle(input()),r=checked(b);
  const broken=structuredClone(b);broken.elementEdges=broken.elementEdges.filter(e=>e.from!=="annual.branch"&&e.to!=="annual.stem");
  const s=checked(broken);expect(s.findings.some(f=>f.id==="R16")).toBe(false);
  expect(s.findings.some(f=>f.id==="R17")).toBe(false);
  expect(s.findings.some(f=>f.id==="R18")).toBe(false);
  expect(r.findings.some(f=>f.id==="R16")).toBe(true);
  expect(outputs.D.findings.some(f=>f.id==="R25")).toBe(true);
  const d=buildEvidenceBundle(input(3));d.elementEdges=d.elementEdges.filter(e=>e.effect!=="same");expect(checked(d).findings.some(f=>f.id==="R25")).toBe(false);
 });
 it("R22 aliases and main-hidden carrier identity; same pair labels preserved once",()=>{
  const b=buildEvidenceBundle(input()),x=new EvidenceIndex(b);
  const branch=x.members.get("natal.month.branch")!,main=x.members.get("natal.month.hidden.main:己")!;
  expect(carrier(branch)).toBe(carrier(main));expect(x.path([branch.id,main.id],[])).toBeNull();
  const g=outputs.A.temporal.relationGroups.find(g=>g.names.includes("충")&&g.names.includes("형"))!;
  expect(g.relationIds).toHaveLength(2);expect(g.effect).toBe("not_determined");
  expect(g.membershipStatus).toBe("confirmed");expect(g.confirmedMemberIds).toEqual(["annual.branch","natal.month.branch"]);
  expect(outputs.A.usedOriginIds).toEqual([...new Set(outputs.A.usedOriginIds)].sort());
 });
 it("R20 requires distinct supported paths; R24 preserves ties and unresolved",()=>{
  const r=outputs.C;expect(resolveConflicts([]).coexistence).toEqual([]);
  expect(resolveConflicts([r.findings[0]]).coexistence).toEqual([]);
  const a=r.findings.find(f=>f.id==="R17")!,b=r.findings.find(f=>f.id==="R18")!;
  expect(selectPrimary([a],[],true).status).toBe("selected");
  expect(selectPrimary([a,b],[],true).status).toBe("co_primary");
  expect(selectPrimary([a,b],[{ruleId:"R22",findingIds:[a.id,b.id],kind:"opposing_directions",status:"unresolved",sharedCarrierIds:[],reason:"test"}],true).status).toBe("unresolved");
  expect(selectPrimary([{...a,status:"limited"}],[],true).status).toBe("limited");
  expect(selectPrimary([],[],false).status).toBe("no_supported_finding");
 });
 it("separates observed facts from actual judgment provenance and never treats a shared anchor alone as conflict",()=>{
  const r=outputs.A;expect(r.judgmentFactIds.every(id=>r.usedFactIds.includes(id))).toBe(true);
  expect(r.natal.compoundPaths.some(p=>p.kind==="officer_to_resource")).toBe(true);
  const a=outputs.C.findings.find(f=>f.id==="R17")!,b=outputs.C.findings.find(f=>f.id==="R18")!;
  const one={...a,counterPaths:[{...a.paths[0],carrierIds:["annual.stem","not_a_member_of_other_finding"]}]};
  const two={...b,counterPaths:[]};
  expect(resolveConflicts([one,two]).conflicts[0].kind).not.toBe("opposing_directions");
  for(const c of r.coexistence){expect(c.opportunityFactIds.length).toBeGreaterThan(0);expect(c.burdenFactIds.length).toBeGreaterThan(0);}
  expect(outputs.A.findings.find(f=>f.id==="R15")?.capacityContext).toBe("lower_relative_support");
  expect(outputs.C.findings.find(f=>f.id==="R15")?.capacityContext).toBe("balanced_unresolved");
 });
 it("validator rejects fabricated references, unanchored paths, and duplicate carriers",()=>{
  const b=buildEvidenceBundle(input()),r=checked(b),bad=structuredClone(r);
  bad.findings[0].paths[0].factIds.push("fake");
  bad.findings[0].paths[0].annualAnchorIds=[];bad.findings[0].paths[0].memberIds.push(bad.findings[0].paths[0].memberIds[0]);
  expect(validateInterpretation(b,bad)).toEqual(expect.arrayContaining(["path_fact","unanchored_path","duplicate_carrier"]));
 });
 it("emit actual results and verify 27 original Golden Case IDs represented",()=>{
  expect(fixture.profiles.length+fixture.synthetic.length+6).toBe(27);
  for(const id of [...fixture.profiles.map(r=>r.id),...fixture.synthetic.map(r=>r.id),"N01","N02","N03-missing","N03-overlap","N04","N05","N06"])expect(outputs[id]).toBeDefined();
  save("golden-interpretations",outputs);
  console.log("PHASE1B_GOLDEN "+JSON.stringify(Object.entries(outputs).map(([id,r])=>({id,score:r.natal.strength?.score??null,status:r.primary.status,rules:r.appliedRuleIds,findings:r.findings.map(f=>({id:f.id,anchors:f.annualAnchorIds,paths:f.paths.map(p=>p.memberIds)})),coexistence:r.coexistence.length}))));
 });
});
it("all 1470 independently rebuilt context inputs produce identical interpretation",()=>{
 let count=0;const rows=[];
 for(const row of fixture.profiles.slice(0,5))for(const targetYear of [2025,2026,2027,2028,2029,2030]){
  const i=original(row.profile as YearlyCalculationProfile,targetYear),r=checked(buildEvidenceBundle(i));
  for(const love of LOVE_SITUATIONS)for(const career of CAREER_SITUATIONS){
   const contextual={...i,love:love.key,career:career.key};
   expect(interpretEvidence(buildEvidenceBundle(contextual))).toEqual(r);count++;
  }
  rows.push({id:row.id,targetYear,status:r.primary.status,applied:r.appliedRuleIds,contexts:49});
 }
 expect(count).toBe(1470);save("context-matrix",{count,rows});console.log("PHASE1B_MATRIX "+count);
},120000);
